/**
 * Orchestrates the Guided journey's request-building stages.
 * Route handlers should be thin wrappers around these functions
 * (tech stack §10 — routes stay thin, lib/ holds the logic).
 *
 * CHANGES in THIS revision (on top of the previous one):
 *
 * 4. BUGFIX: generatedRequests has no unique constraint on journeyId
 *    (confirmed from lib/db/schema.ts). The previous
 *    validateJourneyRequest() updated by `eq(journeyId, ...)` — if a
 *    citizen ever regenerates a draft, that's a second row, and the
 *    next edit would silently overwrite BOTH rows with the same
 *    content, corrupting the older row's audit trail. Fixed by
 *    returning the specific row id from generateJourneyRequest() and
 *    updating by primary key from then on. JourneyState/DraftAndCheckStep
 *    must now carry requestId, not rely on journeyId for this.
 *
 * 5. NEW: findAuthority() now persists to authorityMatches (that table
 *    existed in the schema but nothing was writing to it — the
 *    citizen's authority selection was going untracked). Returns
 *    matchId so the selection can be recorded against the same row.
 *    generateJourneyRequest() records the selection by updating
 *    selectedAuthorityId on that row once generation succeeds — i.e.
 *    the selection is only durably recorded once the citizen has
 *    actually committed to it by moving into drafting, not the moment
 *    they merely viewed a candidate.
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
    public readonly journeyId: string
  ) {
    super(
      suitability.verdict === "not_rti_grievance"
        ? "This looks like a grievance or service request, not an information request."
        : "This doesn't appear to be a fit for an RTI information request."
    );
    this.name = "RtiNotApplicableError";
  }
}

/** Step 1. Hard branch, enforced in code (Rule 4). Unchanged from last revision. */
export async function startJourney(rawProblem: string): Promise<{
  journeyId: string;
  suitability: SuitabilityResult;
}> {
  assertNoPii(rawProblem);

  const suitability = await assessSuitability(rawProblem);

  if (suitability.verdict === "not_rti_grievance") {
    const isValidCategory = grievanceChannels.some(
      (c) => c.category === suitability.grievanceCategory
    );
    if (!suitability.grievanceCategory || !isValidCategory) {
      suitability.grievanceCategory = "general_grievance";
    }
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
 * Step 2. NOW PERSISTS — previously this function only called the AI
 * service and returned the result, never writing to authorityMatches
 * despite that table existing in the schema. Returns matchId so the
 * eventual selection can be recorded against this exact row.
 */
export async function findAuthority(args: {
  journeyId: string;
  informationNeeds: string[];
}): Promise<AuthorityMatchResult & { matchId: string }> {
  const result = await matchAuthority(args.informationNeeds);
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
 * Step 3a. Generation only. Records the citizen's authority selection
 * against the specific authorityMatches row (matchId) once generation
 * actually succeeds — deliberately not recorded at the moment of mere
 * selection in the UI, so a failed generation doesn't leave a
 * selectedAuthorityId committed against a draft that was never created.
 *
 * Returns requestId — the caller (validate-request route, eventually
 * DraftAndCheckStep) must use THIS id for all further validation calls
 * against this specific draft, not journeyId. See BUGFIX #4 above.
 */
export async function generateJourneyRequest(args: {
  journeyId: string;
  matchId: string;
  rawProblem: string;
  informationNeeds: string[];
  authorityId: string;
}): Promise<{ requestId: string; request: GeneratedRequest }> {
  const request = await generateRequest(args);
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
 * Step 3b. Updates by PRIMARY KEY (requestId) now, not journeyId — see
 * BUGFIX #4. Always validates the full current question set, fired
 * once right after generation and then re-fired on every citizen edit
 * (debounced client-side).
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