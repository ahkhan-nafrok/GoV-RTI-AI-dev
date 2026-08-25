/**
 * CHANGED: interpretStatus/analyzeResponse/recommendNextAction all
 * return objects with submissionId and source OMITTED (they're called
 * with .omit({ submissionId: true, source: true }) in lib/ai/*.ts,
 * deliberately — the model shouldn't be asked to invent those fields).
 * Those two fields are now merged back on here, before persistence and
 * before the value is returned to the caller. Previously they were
 * missing entirely from the persisted JSON, which would throw the
 * moment any future code tried to parse a stored row back through its
 * real schema (StatusInterpretation / ResponseAnalysis / NextAction all
 * require submissionId and source).
 */

import { nanoid } from "nanoid";
import { db, assertNoPii } from "@/lib/db";
import { submissions, statusEvents, officialResponses } from "@/lib/db/schema";
import { interpretStatus } from "@/lib/ai/statusInterpreter";
import { analyzeResponse } from "@/lib/ai/responseAnalyzer";
import { recommendNextAction } from "@/lib/ai/nextAction";
import type { RequestQuestion, StatusCode } from "@/lib/validation/schema";

/**
 * Simulated submission (tech stack §16, P0 item 8 — "clearly labelled").
 * No real portal integration in scope for the hackathon.
 */
export async function submitJourney(args: {
  journeyId: string;
  authorityId: string;
  questions: RequestQuestion[];
}) {
  const id = nanoid();
  const registrationNumber = `SIM-${id.slice(0, 8).toUpperCase()}`;
  const now = new Date();

  await db.insert(submissions).values({
    id,
    journeyId: args.journeyId,
    authorityId: args.authorityId,
    questionsJson: JSON.stringify(args.questions),
    registrationNumber,
    simulated: true,
    submittedAt: now,
  });

  return { submissionId: id, registrationNumber, submittedAt: now };
}

export async function recordStatus(args: {
  submissionId: string;
  officialStatus: StatusCode;
  officialStatusRaw: string;
}) {
  const rawInterpretation = await interpretStatus(args.officialStatusRaw);
  const interpretation = {
    ...rawInterpretation,
    submissionId: args.submissionId,
    source: "ai_interpretation" as const,
  };

  await db.insert(statusEvents).values({
    id: nanoid(),
    submissionId: args.submissionId,
    officialStatus: args.officialStatus,
    officialStatusRaw: args.officialStatusRaw,
    interpretationJson: JSON.stringify(interpretation),
    occurredAt: new Date(),
  });

  return interpretation;
}

export async function processOfficialResponse(args: {
  submissionId: string;
  questions: RequestQuestion[];
  responseText: string;
}) {
  assertNoPii(args.responseText);

  const rawAnalysis = await analyzeResponse({
    questions: args.questions,
    responseText: args.responseText,
  });
  const analysis = {
    ...rawAnalysis,
    submissionId: args.submissionId,
    source: "ai_interpretation" as const,
  };

  const rawNextAction = await recommendNextAction(analysis);
  const nextAction = {
    ...rawNextAction,
    submissionId: args.submissionId,
    source: "ai_recommendation" as const,
  };

  await db.insert(officialResponses).values({
    id: nanoid(),
    submissionId: args.submissionId,
    rawText: args.responseText,
    analysisJson: JSON.stringify(analysis),
    nextActionJson: JSON.stringify(nextAction),
    receivedAt: new Date(),
  });

  return { analysis, nextAction };
}