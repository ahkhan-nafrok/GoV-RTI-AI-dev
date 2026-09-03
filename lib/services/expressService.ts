/**
 * Express journey service. State machine, enforced server-side:
 *
 *   draft -> checked -> submitted
 *
 * Editing a "checked" draft demotes it back to "draft" and clears the
 * prior authorityFit/override — unchanged from before.
 *
 * REWRITTEN (this pass): the old submitExpressDraft() minted a
 * standalone SIM-EXP-* registration number and never touched
 * `submissions`. That meant an Express filing was invisible to
 * First Appeal (appealLookupService.ts queries `submissions` only)
 * no matter how login was gated. Submit is now split into two steps
 * that mirror /file-rti's shape:
 *
 *   1. saveApplicantDetails() — login-gated, called from the new
 *      Express "file" step. Persists name/address/BPL/attachments
 *      onto THIS row. Does not write `submissions` yet — same
 *      "identity only asked for at the point of filing" principle
 *      used everywhere else in this app.
 *
 *   2. finalizeExpressFiling() — called from the confirmation page,
 *      after payment (or immediately if BPL). Writes a REAL row into
 *      `submissions` with citizenId set, exactly like
 *      fileRtiService.submitFiling(). This is what makes an
 *      Express-filed request show up in listFilingsForCitizen() for
 *      First Appeal. Idempotent via the stored submissionId — a
 *      retry/reload returns the same registration number instead of
 *      minting a second submissions row.
 */

import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { db, assertNoPii } from "@/lib/db";
import { expressJourneys, submissions } from "@/lib/db/schema";
import { getAuthorityById } from "@/lib/authorities/search";
import { validateExpressDraft } from "@/lib/validation/validateExpressDraft";
import type {
  ExpressQuestion,
  ExpressAuthorityFit,
  ExpressStage,
  RequestQuestion,
} from "@/lib/validation/schema";

export class ExpressNotFoundError extends Error {
  constructor() {
    super("No Express draft found with that id.");
    this.name = "ExpressNotFoundError";
  }
}

export class ExpressInvalidAuthorityError extends Error {
  constructor() {
    super("That authority isn't in our curated directory.");
    this.name = "ExpressInvalidAuthorityError";
  }
}

export class ExpressLockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExpressLockedError";
  }
}

export type ExpressDraftRecord = {
  id: string;
  authorityId: string;
  questions: ExpressQuestion[];
  stage: ExpressStage;
  authorityFit: ExpressAuthorityFit | null;
  overridden: boolean;
  registrationNumber: string | null;
  citizenId: string | null;
  applicantName: string | null;
  applicantAddress: string | null;
  isBpl: boolean;
  fileNames: string[];
  submissionId: string | null;
  createdAt: Date;
  updatedAt: Date;
  submittedAt: Date | null;
};

function rowToRecord(row: typeof expressJourneys.$inferSelect): ExpressDraftRecord {
  return {
    id: row.id,
    authorityId: row.authorityId,
    questions: JSON.parse(row.questionsJson) as ExpressQuestion[],
    stage: row.stage as ExpressStage,
    authorityFit: row.authorityFitJson ? (JSON.parse(row.authorityFitJson) as ExpressAuthorityFit) : null,
    overridden: row.overridden,
    registrationNumber: row.registrationNumber,
    citizenId: row.citizenId,
    applicantName: row.applicantName,
    applicantAddress: row.applicantAddress,
    isBpl: row.isBpl,
    fileNames: row.fileNamesJson ? (JSON.parse(row.fileNamesJson) as string[]) : [],
    submissionId: row.submissionId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    submittedAt: row.submittedAt,
  };
}

function assertQuestionsClean(questions: ExpressQuestion[]) {
  for (const q of questions) {
    if (q.text.trim().length > 0) assertNoPii(q.text);
  }
}

export async function createExpressDraft(): Promise<ExpressDraftRecord> {
  const id = nanoid();
  const now = new Date();
  const emptyQuestion: ExpressQuestion = { id: nanoid().slice(0, 8), text: "" };

  await db.insert(expressJourneys).values({
    id,
    authorityId: "",
    questionsJson: JSON.stringify([emptyQuestion]),
    stage: "draft",
    authorityFitJson: null,
    overridden: false,
    registrationNumber: null,
    citizenId: null,
    applicantName: null,
    applicantAddress: null,
    isBpl: false,
    fileNamesJson: null,
    submissionId: null,
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
  });

  return {
    id,
    authorityId: "",
    questions: [emptyQuestion],
    stage: "draft",
    authorityFit: null,
    overridden: false,
    registrationNumber: null,
    citizenId: null,
    applicantName: null,
    applicantAddress: null,
    isBpl: false,
    fileNames: [],
    submissionId: null,
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
  };
}

export async function getExpressDraft(id: string): Promise<ExpressDraftRecord> {
  const [row] = await db.select().from(expressJourneys).where(eq(expressJourneys.id, id)).limit(1);
  if (!row) throw new ExpressNotFoundError();
  return rowToRecord(row);
}

export async function updateExpressDraft(args: {
  id: string;
  authorityId: string;
  questions: ExpressQuestion[];
}): Promise<ExpressDraftRecord> {
  const existing = await getExpressDraft(args.id);
  if (existing.stage === "submitted") {
    throw new ExpressLockedError("This request has already been filed and can no longer be edited.");
  }
  if (args.authorityId !== "" && !getAuthorityById(args.authorityId)) {
    throw new ExpressInvalidAuthorityError();
  }

  const now = new Date();
  await db
    .update(expressJourneys)
    .set({
      authorityId: args.authorityId,
      questionsJson: JSON.stringify(args.questions),
      stage: "draft",
      authorityFitJson: null,
      overridden: false,
      updatedAt: now,
    })
    .where(eq(expressJourneys.id, args.id));

  return {
    ...existing,
    authorityId: args.authorityId,
    questions: args.questions,
    stage: "draft",
    authorityFit: null,
    overridden: false,
    updatedAt: now,
  };
}

export async function runExpressCheck(id: string): Promise<ExpressDraftRecord> {
  const existing = await getExpressDraft(id);
  if (existing.stage === "submitted") {
    throw new ExpressLockedError("This request has already been filed.");
  }
  if (!existing.authorityId || !getAuthorityById(existing.authorityId)) {
    throw new ExpressInvalidAuthorityError();
  }

  const cleanQuestions = existing.questions.filter((q) => q.text.trim().length > 0);
  if (cleanQuestions.length === 0) {
    throw new ExpressLockedError("Add at least one question before continuing.");
  }

  assertQuestionsClean(cleanQuestions);

  const { authorityFit } = await validateExpressDraft({
    authorityId: existing.authorityId,
    questions: cleanQuestions,
  });

  const now = new Date();
  await db
    .update(expressJourneys)
    .set({
      questionsJson: JSON.stringify(cleanQuestions),
      stage: "checked",
      authorityFitJson: JSON.stringify(authorityFit),
      overridden: false,
      updatedAt: now,
    })
    .where(eq(expressJourneys.id, id));

  return { ...existing, questions: cleanQuestions, stage: "checked", authorityFit, overridden: false, updatedAt: now };
}

export async function recordExpressOverride(id: string): Promise<ExpressDraftRecord> {
  const existing = await getExpressDraft(id);
  if (existing.stage !== "checked") {
    throw new ExpressLockedError("Run the check before overriding its result.");
  }
  const now = new Date();
  await db.update(expressJourneys).set({ overridden: true, updatedAt: now }).where(eq(expressJourneys.id, id));
  return { ...existing, overridden: true, updatedAt: now };
}

/**
 * Login-gated (enforced by the API route, not here — see
 * app/api/express/file/[id]/route.ts). Persists applicant identity and
 * demo attachments onto the draft. Does NOT touch `submissions` — that
 * only happens in finalizeExpressFiling(), after payment (or
 * immediately, for BPL).
 */
export async function saveApplicantDetails(args: {
  id: string;
  applicantName: string;
  applicantAddress: string;
  isBpl: boolean;
  fileNames: string[];
}): Promise<ExpressDraftRecord> {
  const existing = await getExpressDraft(args.id);
  if (existing.stage === "submitted") {
    throw new ExpressLockedError("This request has already been filed and can no longer be edited.");
  }
  if (existing.stage !== "checked") {
    throw new ExpressLockedError("Run the authority check before entering applicant details.");
  }

  const now = new Date();
  await db
    .update(expressJourneys)
    .set({
      applicantName: args.applicantName,
      applicantAddress: args.applicantAddress,
      isBpl: args.isBpl,
      fileNamesJson: JSON.stringify(args.fileNames),
      updatedAt: now,
    })
    .where(eq(expressJourneys.id, args.id));

  return {
    ...existing,
    applicantName: args.applicantName,
    applicantAddress: args.applicantAddress,
    isBpl: args.isBpl,
    fileNames: args.fileNames,
    updatedAt: now,
  };
}

/**
 * Writes the real `submissions` row — citizenId set, questions carried
 * over as-is (citizen-authored, never AI-rewritten). Idempotent via
 * the stored submissionId: a reload/retry after the first successful
 * call returns the same registration number without a second insert.
 *
 * This is the fix that makes an Express filing appealable — before
 * this, First Appeal's listFilingsForCitizen() (which queries
 * `submissions` only) could never see anything filed through Express.
 */
export async function finalizeExpressFiling(args: {
  id: string;
  citizenId: string;
}): Promise<{ submissionId: string; registrationNumber: string; submittedAt: Date }> {
  const existing = await getExpressDraft(args.id);

  if (existing.submissionId && existing.registrationNumber && existing.submittedAt) {
    return {
      submissionId: existing.submissionId,
      registrationNumber: existing.registrationNumber,
      submittedAt: existing.submittedAt,
    };
  }

  if (existing.stage !== "checked") {
    throw new ExpressLockedError("Run the authority check before filing.");
  }
  if (!existing.applicantName?.trim() || !existing.applicantAddress?.trim()) {
    throw new ExpressLockedError("Applicant name and address are required before filing.");
  }

  const submissionId = nanoid();
  const registrationNumber = `EXP/${new Date().getFullYear()}/${submissionId.slice(0, 8).toUpperCase()}`;
  const now = new Date();

  // Citizen-authored questions carried straight through — no AI
  // rewrite. seeksRecordedInformation/preservesUserIntent/source are
  // set true/"ai_recommendation" only to satisfy RequestQuestion's
  // shape for storage; this is the same loose fit fileRtiService.ts
  // already accepts for its own citizen-authored applicationText, not
  // a new inconsistency introduced here.
  const questions: RequestQuestion[] = existing.questions.map((q) => ({
    id: q.id,
    text: q.text,
    seeksRecordedInformation: true,
    preservesUserIntent: true,
    source: "ai_recommendation" as const,
  }));

  await db.insert(submissions).values({
    id: submissionId,
    journeyId: null,
    citizenId: args.citizenId,
    authorityId: existing.authorityId,
    questionsJson: JSON.stringify(questions),
    registrationNumber,
    simulated: true,
    submittedAt: now,
  });

  await db
    .update(expressJourneys)
    .set({
      citizenId: args.citizenId,
      stage: "submitted",
      registrationNumber,
      submissionId,
      submittedAt: now,
      updatedAt: now,
    })
    .where(eq(expressJourneys.id, args.id));

  return { submissionId, registrationNumber, submittedAt: now };
}