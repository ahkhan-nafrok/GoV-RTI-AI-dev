/**
 * Backs /file-rti — the real RTI-application replica that Guided's
 * Handoff step redirects into, and that Express could eventually reuse.
 *
 * Design point carried over from guided-copy.ts's own Handoff copy
 * ("you'll write your own request in your own words — we don't write
 * it for you"): the citizen writes ONE free-text application, same
 * shape as the real RTI Online form. AI involvement here is advisory
 * only, never authoritative and never pre-filled into the text field:
 *   - generateReferenceQuestions(): "here's what you might ask" —
 *     shown as reference material, never written into the textarea.
 *   - checkApplicationText(): flags issues in what the citizen already
 *     wrote, never rewrites it for them.
 * Neither call blocks filing. This is the intentional re-scoping of
 * lib/ai/requestGenerator.ts and lib/ai/requestQualityCheck.ts.
 *
 * submitFiling() is idempotent by journeyId, same pattern as
 * responseService.ts's submitJourney() and expressService.ts's
 * submitExpressDraft() — a double-click or retry returns the existing
 * filing instead of minting a second registration number.
 *
 * NOTE on RequestQuestion.seeksRecordedInformation/preservesUserIntent/
 * source below: these three fields exist on RequestQuestion to support
 * Call 3's AI-generated questions (requestGenerator.ts) and are typed
 * as a hardcoded literal ("ai_recommendation") for source — there is no
 * "citizen_authored" variant in the schema today. Setting them true/
 * "ai_recommendation" here is a loose type-fit for storage only, NOT a
 * claim that the citizen's own applicationText was AI-generated. This
 * is the exact same acknowledged inconsistency lib/services/
 * expressService.ts's finalizeExpressFiling() carries for the same
 * reason — see that file's inline comment. If this ever needs to be
 * correct (e.g. an audit trail reads `source` to distinguish authorship),
 * RequestQuestion's source field needs a real "citizen_authored" enum
 * value added in lib/validation/schema.ts, and that change must be
 * checked against every AI-facing schema that embeds RequestQuestion
 * under strict JSON-schema mode (see lib/ai/requestGenerator.ts) before
 * shipping it — not done as a drive-by here.
 */

import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { db, assertNoPii } from "@/lib/db";
import { journeys, authorityMatches, submissions } from "@/lib/db/schema";
import { getAuthorityById } from "@/lib/authorities/search";
import { generateRequest } from "@/lib/ai/requestGenerator";
import { checkRequestQuality } from "@/lib/ai/requestQualityCheck";
import type { AiRequestCheck, RequestQuestion, SuitabilityResult } from "@/lib/validation/schema";

export class FileRtiNotFoundError extends Error {
  constructor(message = "We couldn't find that request, or no office has been selected for it yet.") {
    super(message);
    this.name = "FileRtiNotFoundError";
  }
}

export type FilingContext = {
  journeyId: string;
  rawProblem: string;
  authorityId: string;
  authorityName: string;
  informationNeeds: string[];
};

/**
 * Reads what Guided already produced — journeys.rawProblem +
 * authorityMatches.selectedAuthorityId — via journeyId alone. No query
 * string carries problem text or authority; both are looked up
 * server-side, same design decision made when HandoffStep was
 * rewritten to redirect instead of render.
 */
export async function getFilingContext(journeyId: string): Promise<FilingContext> {
  const [journey] = await db.select().from(journeys).where(eq(journeys.id, journeyId)).limit(1);
  if (!journey) throw new FileRtiNotFoundError();

  const [match] = await db
    .select()
    .from(authorityMatches)
    .where(eq(authorityMatches.journeyId, journeyId))
    .limit(1);

  if (!match?.selectedAuthorityId) throw new FileRtiNotFoundError();

  const authority = getAuthorityById(match.selectedAuthorityId);
  if (!authority) throw new FileRtiNotFoundError();

  let informationNeeds: string[] = [];
  if (journey.suitabilityJson) {
    try {
      const suitability = JSON.parse(journey.suitabilityJson) as SuitabilityResult;
      informationNeeds = suitability.informationNeeds ?? [];
    } catch {
      informationNeeds = [];
    }
  }

  return {
    journeyId,
    rawProblem: journey.rawProblem,
    authorityId: authority.id,
    authorityName: authority.name,
    informationNeeds,
  };
}

/** Advisory only — reference questions the citizen can look at, never inserted into their own text field. */
export async function generateReferenceQuestions(journeyId: string): Promise<string[]> {
  const context = await getFilingContext(journeyId);
  const result = await generateRequest({
    rawProblem: context.rawProblem,
    informationNeeds: context.informationNeeds,
    authorityId: context.authorityId,
  });
  return result.questions.map((q) => q.text);
}

/** Advisory only — flags issues in what the citizen already wrote. Never blocks or rewrites. */
export async function checkApplicationText(applicationText: string): Promise<AiRequestCheck> {
  const wrapped: RequestQuestion[] = [
    {
      id: "application",
      text: applicationText,
      seeksRecordedInformation: true,
      preservesUserIntent: true,
      source: "ai_recommendation",
    },
  ];
  return checkRequestQuality(wrapped);
}

function makeRegistrationNumber(id: string): string {
  const year = new Date().getFullYear();
  return `RTI/${year}/${id.slice(0, 8).toUpperCase()}`;
}

export type FilingRecord = {
  submissionId: string;
  registrationNumber: string;
  submittedAt: Date;
};

/**
 * Idempotent by journeyId. PII-checks the citizen's own text at this
 * boundary (once, at the point of actually filing — same discipline
 * as requestService.ts's startJourney() and expressService.ts's
 * runExpressCheck()), not on every keystroke.
 */
export async function submitFiling(args: {
  journeyId: string;
  citizenId: string;
  applicationText: string;
}): Promise<FilingRecord> {
  const [existing] = await db
    .select()
    .from(submissions)
    .where(eq(submissions.journeyId, args.journeyId))
    .limit(1);

  if (existing) {
    return {
      submissionId: existing.id,
      registrationNumber: existing.registrationNumber,
      submittedAt: existing.submittedAt,
    };
  }

  assertNoPii(args.applicationText);

  const context = await getFilingContext(args.journeyId);

  const id = nanoid();
  const registrationNumber = makeRegistrationNumber(id);
  const now = new Date();

  const questions: RequestQuestion[] = [
    {
      id: "application",
      text: args.applicationText,
      seeksRecordedInformation: true,
      preservesUserIntent: true,
      source: "ai_recommendation",
    },
  ];

  await db.insert(submissions).values({
    id,
    journeyId: args.journeyId,
    citizenId: args.citizenId,
    authorityId: context.authorityId,
    questionsJson: JSON.stringify(questions),
    registrationNumber,
    simulated: true,
    submittedAt: now,
  });

  return { submissionId: id, registrationNumber, submittedAt: now };
}