/**
 * Orchestrates the Guided journey's request-building stages.
 * Route handlers should be thin wrappers around these functions
 * (tech stack §10 — routes stay thin, lib/ holds the logic).
 *
 * FIXES applied across this file (cumulative):
 *
 * 1. startJourney(): if informationNeeds comes back empty on an
 *    rti_appropriate/uncertain verdict, there's nothing for
 *    AuthorityStep to act on and /api/guided/authority's Zod .min(1)
 *    would 400 with no recovery path. Reroutes to the already-built
 *    not_rti_other dead-end-avoidance UI instead of inventing a new
 *    failure state.
 *
 * 2. findAuthority(): AuthorityCandidate.authorityId is a plain
 *    z.string(), NOT validated against the curated dataset before this
 *    fix — a hallucinated id could reach the citizen as a broken
 *    authority name. Now filtered through getAuthorityById() before
 *    persisting, same discipline already used for grievanceCategory.
 *
 * 3. generateJourneyRequest(): if GeneratedRequest.questions comes back
 *    empty, the draft was previously persisted anyway and the very
 *    next auto-triggered validate-request call would 400 against Zod's
 *    .min(1) — a failure that was silently swallowed client-side (see
 *    DraftAndCheckStep fix). Now throws AiServiceError BEFORE any DB
 *    insert, routing into the existing "generation failed, retry" UI.
 *
 * 4. generateJourneyRequest(): also asserts the model's echoed
 *    authorityId matches what the citizen actually selected, overriding
 *    to the citizen's selection if they ever drift — downstream code
 *    already always uses the citizen's selection, so this just keeps
 *    the persisted record consistent with what's actually used.
 *
 * 5. generatedRequests has no unique constraint on journeyId. A second
 *    draft for the same journey previously risked corrupting the older
 *    row's audit trail if updates were keyed by journeyId. Fixed by
 *    returning and keying on the row id (requestId) instead.
 *
 * 6. findAuthority() persists to authorityMatches (existed in schema,
 *    nothing wrote to it before). Returns matchId so the selection can
 *    be recorded against the same row once generation actually
 *    succeeds — not at the moment of mere UI selection.
 */

import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { db, assertNoPii } from "@/lib/db";
import { journeys, authorityMatches, generatedRequests } from "@/lib/db/schema";
import { assessSuitability } from "@/lib/ai/suitability";
import { matchAuthority } from "@/lib/ai/authorityMatcher";
import { generateRequest } from "@/lib/ai/requestGenerator";
import { validateRequest } from "@/lib/validation/validateRequest";
import { grievanceChannels } from "@/lib/grievance-channels/channels";
import { getAuthorityById } from "@/lib/authorities/search";
import { AiServiceError } from "@/lib/ai/client";
import type {
  SuitabilityResult,
  AuthorityMatchResult,
  GeneratedRequest,
  RequestValidation,
  RequestQuestion,
} from "@/lib/validation/schema";

export class RtiNotApplicableError extends Error {
  constructor(
    public readonly suitability: SuitabilityResult,
    public readonly journeyId: string,
  ) {
    super(
      suitability.verdict === "not_rti_grievance"
        ? "This looks like a grievance or service request, not an information request."
        : "This doesn't appear to be a fit for an RTI information request.",
    );
    this.name = "RtiNotApplicableError";
  }
}

/** Step 1. Hard branch, enforced in code (Rule 4). */
export async function startJourney(rawProblem: string): Promise<{
  journeyId: string;
  suitability: SuitabilityResult;
}> {
  assertNoPii(rawProblem);

  const suitability = await assessSuitability(rawProblem);

  if (suitability.verdict === "not_rti_grievance") {
    const isValidCategory = grievanceChannels.some((c) => c.category === suitability.grievanceCategory);
    if (!suitability.grievanceCategory || !isValidCategory) {
      suitability.grievanceCategory = "general_grievance";
    }
  }

  // FIX #1 — empty informationNeeds on an otherwise-applicable verdict
  // has nowhere useful to go. Reroute to not_rti_other's existing UI
  // rather than let it 400 further downstream with no recovery path.
  if (
    (suitability.verdict === "rti_appropriate" || suitability.verdict === "uncertain") &&
    suitability.informationNeeds.length === 0
  ) {
    suitability.verdict = "not_rti_other";
    suitability.reasoningSummary =
      suitability.reasoningSummary +
      " We weren't able to identify specific recorded information to request from this description — try adding more detail about what you want to know.";
  }

  const journeyId = nanoid();
  const now = new Date();

  await db.insert(journeys).values({
    id: journeyId,
    rawProblem,
    suitabilityJson: JSON.stringify(suitability),
    createdAt: now,
    updatedAt: now,
  });

  if (suitability.verdict === "not_rti_grievance" || suitability.verdict === "not_rti_other") {
    throw new RtiNotApplicableError(suitability, journeyId);
  }

  return { journeyId, suitability };
}

/**
 * Step 2. Persists AND validates (FIX #2) — AuthorityCandidate.authorityId
 * is only ever a plain z.string(); this is what actually enforces "must
 * exist in the curated dataset" before anything reaches the citizen or
 * gets persisted.
 */
export async function findAuthority(args: {
  journeyId: string;
  informationNeeds: string[];
}): Promise<AuthorityMatchResult & { matchId: string }> {
  const rawResult = await matchAuthority(args.informationNeeds);

  const validCandidates = rawResult.candidates.filter((c) => getAuthorityById(c.authorityId) !== undefined);
  const droppedCount = rawResult.candidates.length - validCandidates.length;
  if (droppedCount > 0) {
    console.warn(
      `matchAuthority() returned ${droppedCount} candidate(s) with an authorityId not in the curated dataset — dropped before persisting.`,
    );
  }

  const result: AuthorityMatchResult = {
    candidates: validCandidates,
    noConfidentMatch: rawResult.noConfidentMatch || validCandidates.length === 0,
  };

  const matchId = nanoid();
  await db.insert(authorityMatches).values({
    id: matchId,
    journeyId: args.journeyId,
    matchResultJson: JSON.stringify(result),
    selectedAuthorityId: null,
    createdAt: new Date(),
  });

  return { ...result, matchId };
}

/**
 * Step 3a. Generation only (FIX #3, #4). Records the citizen's authority
 * selection against the specific authorityMatches row once generation
 * actually succeeds — not at the moment of mere UI selection, so a
 * failed generation doesn't leave a selection committed against a draft
 * that was never created.
 *
 * Returns requestId — the caller must use THIS id for all further
 * validation calls against this specific draft, not journeyId.
 */
export async function generateJourneyRequest(args: {
  journeyId: string;
  matchId: string;
  rawProblem: string;
  informationNeeds: string[];
  authorityId: string;
}): Promise<{ requestId: string; request: GeneratedRequest }> {
  const request = await generateRequest(args);

  // FIX #3 — GeneratedRequest.questions has no .min(1) (strict-schema
  // constraint). Zero questions would previously persist fine, then
  // fail silently on the very next auto-triggered validate-request
  // call. Fail loudly here instead, using an error type the route
  // already maps to an existing, working "generation failed, retry" UI.
  if (request.questions.length === 0) {
    throw new AiServiceError("The draft came back with no questions to review.");
  }

  // FIX #4 — keep the persisted record consistent with what's actually
  // used downstream (the citizen's own selection), in case the model's
  // echoed authorityId ever drifts from the prompt's target.
  if (request.authorityId !== args.authorityId) {
    console.warn(
      `generateRequest() echoed authorityId "${request.authorityId}" but the citizen selected "${args.authorityId}" — overriding to the citizen's selection.`,
    );
    request.authorityId = args.authorityId;
  }

  const requestId = nanoid();

  await db.insert(generatedRequests).values({
    id: requestId,
    journeyId: args.journeyId,
    requestJson: JSON.stringify(request),
    validationJson: null,
    createdAt: new Date(),
  });

  await db
    .update(authorityMatches)
    .set({ selectedAuthorityId: args.authorityId })
    .where(eq(authorityMatches.id, args.matchId));

  return { requestId, request };
}

/**
 * Step 3b. Updates by PRIMARY KEY (requestId), not journeyId (FIX #5).
 * Always validates the full current question set, fired once right
 * after generation and then re-fired on every citizen edit (debounced
 * client-side).
 */
export async function validateJourneyRequest(args: {
  requestId: string;
  authorityId: string;
  questions: RequestQuestion[];
}): Promise<RequestValidation> {
  const validation = await validateRequest({
    authorityId: args.authorityId,
    questions: args.questions,
  });

  await db
    .update(generatedRequests)
    .set({
      requestJson: JSON.stringify({ authorityId: args.authorityId, questions: args.questions }),
      validationJson: JSON.stringify(validation),
    })
    .where(eq(generatedRequests.id, args.requestId));

  return validation;
}