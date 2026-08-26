/**
 * Read-only query layer for View Status, View History, and Case Detail.
 * Deliberately separate from requestService.ts / responseService.ts,
 * which own the WRITE side of the Guided journey and the status/
 * response recording flow — this file only ever SELECTs. No AI calls
 * happen here. Live AI interpretation for a single case is layered on
 * top by app/api/case-status/route.ts (single-case lookup — cheap to
 * compute live). View History's list route (app/api/case-history/
 * route.ts) deliberately does NOT call any lib/ai/* function itself —
 * it reads the cachedInterpretation / cachedAnalysis / cachedNextAction
 * fields below, populated once at seed time by
 * scripts/seed-demo-cases.ts, not recomputed per request.
 *
 * ADDED: submissionExists() — cheap existence check used by
 * app/api/guided/status/route.ts and .../analyze-response/route.ts to
 * fail fast with a clear 404 before spending a model call or hitting a
 * raw FK constraint error that doesn't match those routes' error-type
 * branches.
 *
 * ADDED: getCaseDetailBySubmissionId() — powers the real /cases/[id]
 * page. Previously components/case-detail.tsx rendered identical
 * hardcoded content for every case regardless of id; this is the real
 * per-case read it was missing. Keyed by submissionId (not
 * registrationNumber) because that's how View History actually links
 * to this page.
 */

import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { submissions, statusEvents, officialResponses } from "@/lib/db/schema";
import type { RequestQuestion, StatusCode } from "@/lib/validation/schema";

export type CaseRecord = {
  submissionId: string;
  registrationNumber: string;
  authorityId: string;
  questions: RequestQuestion[];
  submittedAt: Date;
  latestStatus: {
    officialStatus: StatusCode;
    officialStatusRaw: string;
    occurredAt: Date;
  } | null;
  officialResponse: {
    rawText: string;
    receivedAt: Date;
  } | null;
};

export type DeadlineInfo = {
  daysElapsed: number;
  daysRemaining: number; // negative once overdue
  isOverdue: boolean;
};

const REPLY_DEADLINE_DAYS = 30;

export function computeDeadlineInfo(submittedAt: Date, now: Date = new Date()): DeadlineInfo {
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysElapsed = Math.floor((now.getTime() - submittedAt.getTime()) / msPerDay);
  const daysRemaining = REPLY_DEADLINE_DAYS - daysElapsed;
  return { daysElapsed, daysRemaining, isOverdue: daysRemaining < 0 };
}

export async function submissionExists(submissionId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(eq(submissions.id, submissionId))
    .limit(1);
  return Boolean(row);
}

export async function getCaseByRegistrationNumber(registrationNumber: string): Promise<CaseRecord | null> {
  const [submission] = await db
    .select()
    .from(submissions)
    .where(eq(submissions.registrationNumber, registrationNumber.trim()))
    .limit(1);

  if (!submission) return null;
  return assembleCaseRecord(submission);
}

async function assembleCaseRecord(submission: typeof submissions.$inferSelect): Promise<CaseRecord> {
  const [latestStatusRow] = await db
    .select()
    .from(statusEvents)
    .where(eq(statusEvents.submissionId, submission.id))
    .orderBy(desc(statusEvents.occurredAt))
    .limit(1);

  const [responseRow] = await db
    .select()
    .from(officialResponses)
    .where(eq(officialResponses.submissionId, submission.id))
    .orderBy(desc(officialResponses.receivedAt))
    .limit(1);

  return {
    submissionId: submission.id,
    registrationNumber: submission.registrationNumber,
    authorityId: submission.authorityId,
    questions: JSON.parse(submission.questionsJson) as RequestQuestion[],
    submittedAt: submission.submittedAt,
    latestStatus: latestStatusRow
      ? {
          officialStatus: latestStatusRow.officialStatus as StatusCode,
          officialStatusRaw: latestStatusRow.officialStatusRaw,
          occurredAt: latestStatusRow.occurredAt,
        }
      : null,
    officialResponse: responseRow
      ? { rawText: responseRow.rawText, receivedAt: responseRow.receivedAt }
      : null,
  };
}

// ---------------------------------------------------------------------------
// Case Detail — single case, keyed by submissionId, includes cached AI.
// ---------------------------------------------------------------------------

export type CachedInterpretation = { explanation: string; whatToDoNow: string };
export type CachedQuestionAssessment = { questionId: string; outcome: string; explanation: string };
export type CachedAnalysis = { perQuestion: CachedQuestionAssessment[]; overallAssessment: string };
export type CachedNextAction = { action: string; explanation: string };

export type CaseDetailRecord = CaseRecord & {
  cachedInterpretation: CachedInterpretation | null;
  cachedAnalysis: CachedAnalysis | null;
  cachedNextAction: CachedNextAction | null;
};

export async function getCaseDetailBySubmissionId(submissionId: string): Promise<CaseDetailRecord | null> {
  const [submission] = await db.select().from(submissions).where(eq(submissions.id, submissionId)).limit(1);
  if (!submission) return null;

  const [latestStatusRow] = await db
    .select()
    .from(statusEvents)
    .where(eq(statusEvents.submissionId, submission.id))
    .orderBy(desc(statusEvents.occurredAt))
    .limit(1);

  const [responseRow] = await db
    .select()
    .from(officialResponses)
    .where(eq(officialResponses.submissionId, submission.id))
    .orderBy(desc(officialResponses.receivedAt))
    .limit(1);

  return {
    submissionId: submission.id,
    registrationNumber: submission.registrationNumber,
    authorityId: submission.authorityId,
    questions: JSON.parse(submission.questionsJson) as RequestQuestion[],
    submittedAt: submission.submittedAt,
    latestStatus: latestStatusRow
      ? {
          officialStatus: latestStatusRow.officialStatus as StatusCode,
          officialStatusRaw: latestStatusRow.officialStatusRaw,
          occurredAt: latestStatusRow.occurredAt,
        }
      : null,
    officialResponse: responseRow
      ? { rawText: responseRow.rawText, receivedAt: responseRow.receivedAt }
      : null,
    cachedInterpretation: latestStatusRow?.interpretationJson
      ? (JSON.parse(latestStatusRow.interpretationJson) as CachedInterpretation)
      : null,
    cachedAnalysis: responseRow?.analysisJson ? (JSON.parse(responseRow.analysisJson) as CachedAnalysis) : null,
    cachedNextAction: responseRow?.nextActionJson
      ? (JSON.parse(responseRow.nextActionJson) as CachedNextAction)
      : null,
  };
}

// ---------------------------------------------------------------------------
// View History — full list, cached AI fields only, no live model calls.
// ---------------------------------------------------------------------------

export type CaseSummary = {
  submissionId: string;
  registrationNumber: string;
  authorityId: string;
  submittedAt: Date;
  officialStatus: StatusCode | null;
  officialStatusRaw: string | null;
  hasResponse: boolean;
  cachedInterpretation: CachedInterpretation | null;
  cachedAnalysis: CachedAnalysis | null;
  cachedNextAction: CachedNextAction | null;
};

export async function listAllCases(): Promise<CaseSummary[]> {
  const rows = await db.select().from(submissions).orderBy(desc(submissions.submittedAt));

  return Promise.all(
    rows.map(async (submission) => {
      const [latestStatus] = await db
        .select()
        .from(statusEvents)
        .where(eq(statusEvents.submissionId, submission.id))
        .orderBy(desc(statusEvents.occurredAt))
        .limit(1);

      const [response] = await db
        .select()
        .from(officialResponses)
        .where(eq(officialResponses.submissionId, submission.id))
        .orderBy(desc(officialResponses.receivedAt))
        .limit(1);

      return {
        submissionId: submission.id,
        registrationNumber: submission.registrationNumber,
        authorityId: submission.authorityId,
        submittedAt: submission.submittedAt,
        officialStatus: (latestStatus?.officialStatus as StatusCode) ?? null,
        officialStatusRaw: latestStatus?.officialStatusRaw ?? null,
        hasResponse: Boolean(response),
        cachedInterpretation: latestStatus?.interpretationJson
          ? (JSON.parse(latestStatus.interpretationJson) as CachedInterpretation)
          : null,
        cachedAnalysis: response?.analysisJson ? (JSON.parse(response.analysisJson) as CachedAnalysis) : null,
        cachedNextAction: response?.nextActionJson
          ? (JSON.parse(response.nextActionJson) as CachedNextAction)
          : null,
      };
    }),
  );
}