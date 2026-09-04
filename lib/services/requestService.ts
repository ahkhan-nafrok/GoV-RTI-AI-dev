/**
 * FIXED (this revision): startJourney() now actually computes and
 * returns rtiApplicable instead of leaving it for the caller to
 * hardcode. app/api/guided/suitability/route.ts was previously
 * returning `rtiApplicable: true` unconditionally on every success
 * path — meaning AssessmentStep's grievance-redirect box never
 * rendered for any verdict, including a plain not_rti_grievance case.
 *
 * rtiApplicable is true only for "rti_appropriate" and "uncertain" —
 * false for "not_rti_grievance" and "not_rti_other". This also
 * correctly reflects the existing in-function reassignment: a verdict
 * that started as "rti_appropriate"/"uncertain" but had zero
 * informationNeeds gets rewritten to "not_rti_other" a few lines below
 * — rtiApplicable is computed AFTER that reassignment, so it reflects
 * the final verdict, not the model's original one.
 *
 * RtiNotApplicableError is no longer thrown anywhere (Round 2 changed
 * this to a soft branch, not a hard exit) — left defined, unused, for
 * now rather than deleted, since app/api/guided/suitability/route.ts
 * still has a (now dead) catch branch for it. Safe to remove both in
 * a later pass; not a build-breaker to leave as-is.
 *
 * FIXED (this revision): findAuthority() built its AuthorityMatchResult
 * without the required top-level `source` field — AuthorityMatchResult
 * in lib/validation/schema.ts requires candidates, noConfidentMatch,
 * AND source: "ai_recommendation" on the object itself (separate from
 * each candidate's own per-item source field). This result genuinely
 * is AI-generated — it comes directly from matchAuthority() — so
 * "ai_recommendation" is the correct, non-workaround value here,
 * unlike the RequestQuestion.source loose-fit case elsewhere in the
 * codebase (see fileRtiService.ts / expressService.ts for that
 * distinction).
 */

import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { db, assertNoPii } from "@/lib/db";
import { journeys, authorityMatches } from "@/lib/db/schema";
import { assessSuitability } from "@/lib/ai/suitability";
import { matchAuthority } from "@/lib/ai/authorityMatcher";
import { grievanceChannels } from "@/lib/grievance-channels/channels";
import { getAuthorityById } from "@/lib/authorities/search";
import type { SuitabilityResult, AuthorityMatchResult } from "@/lib/validation/schema";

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

export async function startJourney(rawProblem: string): Promise<{
  journeyId: string;
  suitability: SuitabilityResult;
  rtiApplicable: boolean;
}> {
  assertNoPii(rawProblem);

  const suitability = await assessSuitability(rawProblem);

  if (suitability.verdict === "not_rti_grievance") {
    const isValidCategory = grievanceChannels.some((c) => c.category === suitability.grievanceCategory);
    if (!suitability.grievanceCategory || !isValidCategory) {
      suitability.grievanceCategory = "general_grievance";
    }
  }

  if (
    (suitability.verdict === "rti_appropriate" || suitability.verdict === "uncertain") &&
    suitability.informationNeeds.length === 0
  ) {
    suitability.verdict = "not_rti_other";
    suitability.reasoningSummary +=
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

  const rtiApplicable = suitability.verdict === "rti_appropriate" || suitability.verdict === "uncertain";

  return { journeyId, suitability, rtiApplicable };
}

export async function findAuthority(args: {
  journeyId: string;
  informationNeeds: string[];
}): Promise<AuthorityMatchResult & { matchId: string }> {
  const rawResult = await matchAuthority(args.informationNeeds);

  const validCandidates = rawResult.candidates.filter((c) => getAuthorityById(c.authorityId) !== undefined);
  const droppedCount = rawResult.candidates.length - validCandidates.length;
  if (droppedCount > 0) {
    console.warn(`matchAuthority() returned ${droppedCount} candidate(s) not in the curated dataset — dropped.`);
  }

  const result: AuthorityMatchResult = {
    candidates: validCandidates,
    noConfidentMatch: rawResult.noConfidentMatch || validCandidates.length === 0,
    source: "ai_recommendation",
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

export async function confirmAuthoritySelection(args: { matchId: string; authorityId: string }): Promise<void> {
  if (!getAuthorityById(args.authorityId)) {
    throw new Error(`confirmAuthoritySelection: "${args.authorityId}" is not in the curated authority dataset.`);
  }
  await db
    .update(authorityMatches)
    .set({ selectedAuthorityId: args.authorityId })
    .where(eq(authorityMatches.id, args.matchId));
}