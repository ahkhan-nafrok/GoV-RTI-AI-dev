/**
 * Backs the upgraded First Appeal gate — checks a citizen-entered RTI
 * Request Registration No. against real filings in `submissions`,
 * scoped to the logged-in citizenId. Replaces the original gate, which
 * accepted any typed registration number with zero verification.
 *
 * A reg-no that exists but belongs to a different citizen returns null,
 * same as a reg-no that doesn't exist at all — don't leak whether a
 * number is valid under someone else's account.
 */

import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { submissions } from "@/lib/db/schema";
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

/** All of a citizen's filings, eligible for appeal — lets them pick from a list instead of retyping a reg-no from memory. */
export async function listFilingsForCitizen(citizenId: string): Promise<FilingLookup[]> {
  const rows = await db.select().from(submissions).where(eq(submissions.citizenId, citizenId));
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