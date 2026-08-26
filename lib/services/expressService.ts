/**
 * Express journey service. State machine, enforced server-side:
 *
 *   draft -> checked -> submitted
 *
 * Editing a "checked" draft demotes it back to "draft" and clears the
 * prior authorityFit/override — an edited draft must re-earn its
 * check. "submitted" is terminal and immutable: no write here ever
 * touches questions/authorityId/authorityFit once reached.
 *
 * submitExpressDraft() is idempotent by design — a kill-switch button
 * that clears client state immediately is exactly the UI shape that
 * produces double-submits (slow network, double-tap, retry), so
 * resubmitting an already-submitted draft returns the existing
 * registrationNumber instead of minting a second one.
 *
 * FIX (earlier pass): createExpressDraft() previously required a
 * valid authorityId and non-empty questions at creation time — but the
 * entry flow (app/(express)/express/page.tsx) creates an EMPTY shell
 * before the citizen has chosen anything, then redirects into
 * /express/draft/[id] where authority + questions are actually filled
 * in. The old signature would have thrown ExpressInvalidAuthorityError
 * on the very first call. createExpressDraft() now takes no args and
 * seeds authorityId: "" (a valid "not chosen yet" sentinel) plus one
 * empty question stub. updateExpressDraft() correspondingly treats
 * authorityId: "" as a valid intermediate state during drafting —
 * only validated against the curated dataset once the citizen has
 * actually picked something. The deterministic check in
 * validateExpressDraft() still fails closed on an empty/invalid
 * authority when the citizen tries to proceed to the check stage —
 * this only stops autosave from erroring out on every keystroke before
 * that point. Empty-text questions are filtered out before the PII
 * check (nothing to check in blank text) but kept in the persisted
 * array so the citizen doesn't lose an in-progress blank field on
 * autosave.
 *
 * FIX (this pass, AUDIT.md §2.4): the PII check has been MOVED off
 * updateExpressDraft() (autosave, fired on a 600ms debounce on every
 * keystroke) and now only runs once, in runExpressCheck(), at the
 * point the citizen actually tries to proceed past drafting — the same
 * "check once, at the boundary" pattern Guided already uses (see
 * requestService.ts's startJourney(), which checks PII once on intake
 * submission, not per keystroke).
 *
 * Why: assertNoPii()'s Aadhaar-shaped pattern matches ANY 12-digit
 * run, not just Aadhaar numbers. With the check on every autosave, a
 * citizen mid-typing a legitimate long reference number (a PF account
 * number, a transaction id) could get a hard error thrown WHILE THEY
 * WERE STILL TYPING, before the sentence was even finished — a real
 * risk of interrupting a live demo or a real citizen's flow for no
 * reason. Moving the check to the check-stage boundary means autosave
 * always succeeds (nothing is silently dropped or blocked while
 * drafting), and the PII rejection still fires — just once, at a
 * point where the citizen has actually finished writing and it's a
 * meaningful moment to stop them, exactly mirroring how Guided already
 * behaves.
 *
 * This does mean a draft with PII-shaped text can sit in the database
 * for as long as the citizen is still drafting (unsubmitted, editable,
 * same trust boundary as any other in-progress draft) — acceptable for
 * this product's scope, and no worse than Guided's own rawProblem,
 * which is likewise only checked once, at its own submission boundary.
 */

import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { db, assertNoPii } from "@/lib/db";
import { expressJourneys } from "@/lib/db/schema";
import { getAuthorityById } from "@/lib/authorities/search";
import { validateExpressDraft } from "@/lib/validation/validateExpressDraft";
import type { ExpressQuestion, ExpressAuthorityFit, ExpressStage } from "@/lib/validation/schema";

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
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    submittedAt: row.submittedAt,
  };
}

/**
 * Only checks non-blank question text — a blank in-progress field has
 * nothing to scan. Called ONLY from runExpressCheck() now (see FIX
 * above) — not from updateExpressDraft()/autosave.
 */
function assertQuestionsClean(questions: ExpressQuestion[]) {
  for (const q of questions) {
    if (q.text.trim().length > 0) assertNoPii(q.text);
  }
}

/**
 * Creates an empty shell — no authority, one blank question stub.
 * The citizen fills both in on /express/draft/[id]. Nothing here needs
 * validating yet; validation happens at runExpressCheck / the
 * deterministic gate before a citizen can proceed past draft.
 */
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

/**
 * Refused outright once submitted — the terminal state is immutable,
 * not just conventionally uneditable.
 *
 * authorityId === "" is accepted as a valid mid-draft state (citizen
 * hasn't picked an authority yet) — only a NON-empty authorityId is
 * checked against the curated dataset. This is what makes autosave
 * safe to fire from the very first keystroke, before an authority is
 * chosen, without erroring on every call.
 *
 * FIX (AUDIT.md §2.4): no longer calls assertQuestionsClean() here —
 * see file header. Autosave persists whatever the citizen has typed
 * so far, PII-shaped or not; the check now happens once, in
 * runExpressCheck(), when the citizen tries to proceed.
 */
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
      stage: "draft", // demote — an edited draft must re-earn its check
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

/**
 * FIX (AUDIT.md §2.4): now calls assertQuestionsClean() — this is the
 * single point where PII is checked for Express, at the moment the
 * citizen tries to move past drafting into the check stage. See file
 * header for why this moved here from updateExpressDraft().
 */
export async function runExpressCheck(id: string): Promise<ExpressDraftRecord> {
  const existing = await getExpressDraft(id);
  if (existing.stage === "submitted") {
    throw new ExpressLockedError("This request has already been filed.");
  }
  if (!existing.authorityId || !getAuthorityById(existing.authorityId)) {
    throw new ExpressInvalidAuthorityError();
  }

  // Strip blank questions before this point runs — defensive, not just
  // relying on the client to have filtered. Neither the AI check nor a
  // filed record should ever see an empty question.
  const cleanQuestions = existing.questions.filter((q) => q.text.trim().length > 0);
  if (cleanQuestions.length === 0) {
    throw new ExpressLockedError("Add at least one question before continuing.");
  }

  // PII boundary — once, here, not on every autosave keystroke.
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

/** Logged when the citizen keeps their own selection after a ⚠ — audit-trail instinct, same as authorityMatches. */
export async function recordExpressOverride(id: string): Promise<ExpressDraftRecord> {
  const existing = await getExpressDraft(id);
  if (existing.stage !== "checked") {
    throw new ExpressLockedError("Run the check before overriding its result.");
  }
  const now = new Date();
  await db.update(expressJourneys).set({ overridden: true, updatedAt: now }).where(eq(expressJourneys.id, id));
  return { ...existing, overridden: true, updatedAt: now };
}

export async function submitExpressDraft(id: string): Promise<ExpressDraftRecord> {
  const existing = await getExpressDraft(id);
  if (existing.stage === "submitted") return existing; // idempotent — see file header
  if (existing.stage !== "checked") {
    throw new ExpressLockedError("Run the check before filing.");
  }

  const registrationNumber = `SIM-EXP-${id.slice(0, 8).toUpperCase()}`;
  const now = new Date();
  await db
    .update(expressJourneys)
    .set({ stage: "submitted", registrationNumber, submittedAt: now, updatedAt: now })
    .where(eq(expressJourneys.id, id));

  return { ...existing, stage: "submitted", registrationNumber, submittedAt: now, updatedAt: now };
}