/**
 * Backs the First Appeal flow end to end.
 *
 * findFilingByRegNo / listFilingsForCitizen (unchanged) back the GATE —
 * picking which RTI filing to appeal, verified against real
 * `submissions` rows scoped to the logged-in citizenId.
 *
 * submitAppeal (NEW — P2 / AUDIT.md fix) backs the actual appeal
 * write. Previously the confirmation page generated a registration
 * number with Math.random() and persisted nothing at all — the gate
 * being real didn't make the appeal itself real. This closes that:
 * one `appeals` row per (submissionId, citizenId), idempotent, with
 * ownership re-verified server-side against `submissions` rather than
 * trusted from whatever the client sends.
 */

import { nanoid } from "nanoid";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { submissions, appeals } from "@/lib/db/schema";
import { getAuthorityById } from "@/lib/authorities/search";

export type FilingLookup = {
  submissionId: string;
  registrationNumber: string;
  authorityId: string;
  authorityName: string;
  submittedAt: Date;
};

export async function findFilingByRegNo(args: {
  registrationNumber: string;
  citizenId: string;
}): Promise<FilingLookup | null> {
  const regNo = args.registrationNumber.trim();
  if (!regNo) return null;

  const [row] = await db
    .select()
    .from(submissions)
    .where(and(eq(submissions.registrationNumber, regNo), eq(submissions.citizenId, args.citizenId)))
    .limit(1);

  if (!row) return null;

  const authority = getAuthorityById(row.authorityId);
  return {
    submissionId: row.id,
    registrationNumber: row.registrationNumber,
    authorityId: row.authorityId,
    authorityName: authority?.name ?? row.authorityId,
    submittedAt: row.submittedAt,
  };
}

/**
 * All of a citizen's filings, eligible for appeal — lets them pick
 * from a list instead of retyping a reg-no from memory.
 *
 * FIX: previously had no ORDER BY — SQLite doesn't guarantee row order
 * without one, so `filings[0]` wasn't reliably "the most recent
 * filing." Only cosmetic before (appeal-gate-client.tsx renders every
 * item, order didn't matter), but components/official/site-shell.tsx's
 * JudgeSkipButton now specifically relies on `filings[0]` being the
 * most recent one — ordering it explicitly here closes that gap.
 */
export async function listFilingsForCitizen(citizenId: string): Promise<FilingLookup[]> {
  const rows = await db
    .select()
    .from(submissions)
    .where(eq(submissions.citizenId, citizenId))
    .orderBy(desc(submissions.submittedAt));
  return rows.map((row) => {
    const authority = getAuthorityById(row.authorityId);
    return {
      submissionId: row.id,
      registrationNumber: row.registrationNumber,
      authorityId: row.authorityId,
      authorityName: authority?.name ?? row.authorityId,
      submittedAt: row.submittedAt,
    };
  });
}

// ---------------------------------------------------------------------------
// Appeal submission — FIX (P2 / AUDIT.md)
// ---------------------------------------------------------------------------

export class AppealNotFoundError extends Error {
  constructor(message = "We couldn't find that RTI application under your signed-in account.") {
    super(message);
    this.name = "AppealNotFoundError";
  }
}

export type AppealRecord = {
  appealId: string;
  registrationNumber: string;
  submittedAt: Date;
};

function makeAppealRegNo(id: string): string {
  const year = new Date().getFullYear();
  return `DOPTR/A/${year}/${id.slice(0, 8).toUpperCase()}`;
}

/**
 * Idempotent by (submissionId, citizenId) — one First Appeal per RTI
 * filing per citizen. A reload/retry after a successful submission
 * returns the existing appeal instead of creating a duplicate — same
 * pattern as fileRtiService.submitFiling() and
 * expressService.finalizeExpressFiling().
 *
 * Ownership is re-verified here, server-side, against `submissions` —
 * never trust that a submissionId reaching this function actually
 * belongs to the calling citizen just because it came from a prior
 * gate/verify step; a write endpoint checks again independently.
 */
export async function submitAppeal(args: {
  submissionId: string;
  citizenId: string;
  applicantName: string;
  applicantAddress: string;
  isBpl: boolean;
  appealText: string;
  fileName: string | null;
}): Promise<AppealRecord> {
  const [submission] = await db
    .select()
    .from(submissions)
    .where(and(eq(submissions.id, args.submissionId), eq(submissions.citizenId, args.citizenId)))
    .limit(1);

  if (!submission) {
    throw new AppealNotFoundError();
  }

  const [existing] = await db
    .select()
    .from(appeals)
    .where(and(eq(appeals.submissionId, args.submissionId), eq(appeals.citizenId, args.citizenId)))
    .limit(1);

  if (existing) {
    return {
      appealId: existing.id,
      registrationNumber: existing.registrationNumber,
      submittedAt: existing.submittedAt,
    };
  }

  const id = nanoid();
  const registrationNumber = makeAppealRegNo(id);
  const now = new Date();

  await db.insert(appeals).values({
    id,
    submissionId: args.submissionId,
    citizenId: args.citizenId,
    applicantName: args.applicantName,
    applicantAddress: args.applicantAddress,
    isBpl: args.isBpl,
    appealText: args.appealText,
    fileName: args.fileName,
    registrationNumber,
    submittedAt: now,
  });

  return { appealId: id, registrationNumber, submittedAt: now };
}