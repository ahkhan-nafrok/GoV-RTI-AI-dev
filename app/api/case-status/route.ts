/**
 * GET /api/case-status?regNo=...
 *
 * Read-only lookup for View Status. Separate from /api/guided/*
 * (the 7-call Guided journey pipeline) because this isn't a step in
 * that journey — it's a standalone "check any case" utility, same as
 * the real portal's View Status is independent of Submit Request.
 *
 * Branch order matters: the deadline check runs FIRST, before
 * checking whether a status event exists at all. A submission with
 * zero status updates that has also passed 30 days must still be
 * flagged as a deemed refusal — it shouldn't fall through to a
 * generic "submitted" label just because no one ever recorded an
 * explicit "overdue" status event for it. A response actually having
 * arrived always takes priority over the deadline check, since the
 * point is moot once a reply exists.
 *
 * FIX (P5 / AUDIT.md, real fix): the "response received" branch
 * previously discarded the entire case — including the real,
 * already-fetched officialResponse.rawText — whenever analyzeResponse()
 * or recommendNextAction() threw an AiServiceError, returning a bare
 * 502 with zero case data. A citizen with an actual government reply
 * sitting in the DB would see nothing at all just because the AI
 * layer hiccuped. This now fails SOFT for AiServiceError: it still
 * returns the case, the deadline, the official status, AND the raw
 * response text — only `analysis`/`nextAction` come back null, which
 * the client already needs to handle regardless (a case can have a
 * response with no cached analysis yet, e.g. right after
 * fileRtiService submission). AiConfigurationError is left as a hard
 * 503 — that's a genuine deployment problem (missing/misconfigured
 * Azure env vars), not a transient failure, and no amount of
 * fallback data changes that the citizen can't get guidance right now.
 */

import { NextResponse } from "next/server";
import {
  getCaseByRegistrationNumber,
  computeDeadlineInfo,
  type CaseRecord,
} from "@/lib/services/caseLookupService";
import { interpretStatus } from "@/lib/ai/statusInterpreter";
import { analyzeResponse } from "@/lib/ai/responseAnalyzer";
import { recommendNextAction } from "@/lib/ai/nextAction";
import { AiServiceError, AiConfigurationError } from "@/lib/ai/client";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";
import { getAuthorityById } from "@/lib/authorities/search";

function baseCasePayload(caseRecord: CaseRecord, authorityName: string) {
  return {
    submissionId: caseRecord.submissionId,
    registrationNumber: caseRecord.registrationNumber,
    authorityName,
    questions: caseRecord.questions,
    submittedAt: caseRecord.submittedAt,
  };
}

export async function GET(req: Request) {
  const { allowed } = checkRateLimit(getClientIp(req.headers), "case-status");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const regNo = searchParams.get("regNo")?.trim();
  if (!regNo) {
    return NextResponse.json({ error: "Enter a registration number." }, { status: 400 });
  }

  const caseRecord = await getCaseByRegistrationNumber(regNo);
  if (!caseRecord) {
    return NextResponse.json(
      { error: "We couldn't find an application with that registration number." },
      { status: 404 },
    );
  }

  const authority = getAuthorityById(caseRecord.authorityId);
  const authorityName = authority?.name ?? caseRecord.authorityId;
  const deadline = computeDeadlineInfo(caseRecord.submittedAt);
  const base = baseCasePayload(caseRecord, authorityName);

  // Deemed refusal — a pure deadline fact. Checked first, and only
  // overridden by an actual response having arrived.
  if (!caseRecord.officialResponse && deadline.isOverdue) {
    return NextResponse.json({
      case: base,
      deadline,
      officialStatus: "no_response_overdue",
      officialStatusRaw: "No reply was received from the Public Authority within the prescribed period.",
      aiExplanation: null,
      response: null,
      deemedRefusal: true,
    });
  }

  if (!caseRecord.latestStatus) {
    return NextResponse.json({
      case: base,
      deadline,
      officialStatus: "submitted",
      officialStatusRaw: "Application registered and forwarded to the Public Authority.",
      aiExplanation: null,
      response: null,
    });
  }

  const { officialStatus, officialStatusRaw } = caseRecord.latestStatus;

  // Response received — the AI layer's real work: does the reply
  // actually answer what was asked, question by question.
  if (caseRecord.officialResponse) {
    try {
      const analysis = {
        ...(await analyzeResponse({ questions: caseRecord.questions, responseText: caseRecord.officialResponse.rawText })),
        submissionId: caseRecord.submissionId,
        source: "ai_interpretation" as const,
      };
      const nextAction = {
        ...(await recommendNextAction(analysis)),
        submissionId: caseRecord.submissionId,
        source: "ai_recommendation" as const,
      };
      return NextResponse.json({
        case: base,
        deadline,
        officialStatus,
        officialStatusRaw,
        aiExplanation: null,
        response: {
          rawText: caseRecord.officialResponse.rawText,
          receivedAt: caseRecord.officialResponse.receivedAt,
          analysis,
          nextAction,
        },
      });
    } catch (error) {
      if (error instanceof AiConfigurationError) {
        return NextResponse.json({ error: "Guidance isn't available right now. Please try again shortly." }, { status: 503 });
      }
      if (error instanceof AiServiceError) {
        // FIX (P5, real fix): fail soft, not soft-total-discard. The
        // official response text is real, already fetched, and still
        // useful to the citizen even without the AI breakdown — only
        // the analysis/next-action fields become null. The client
        // (case-status page / case-detail) must already tolerate
        // analysis/nextAction being null for other reasons (e.g. a
        // response that hasn't been analyzed yet at all), so this
        // shape is not new to callers, only this failure path
        // reaching it is.
        return NextResponse.json({
          case: base,
          deadline,
          officialStatus,
          officialStatusRaw,
          aiExplanation: null,
          response: {
            rawText: caseRecord.officialResponse.rawText,
            receivedAt: caseRecord.officialResponse.receivedAt,
            analysis: null,
            nextAction: null,
          },
        });
      }
      throw error;
    }
  }

  // Still open (under_process / transferred), not overdue, no response
  // yet — a plain-language explanation genuinely helps here.
  try {
    const aiExplanation = {
      ...(await interpretStatus(officialStatusRaw)),
      submissionId: caseRecord.submissionId,
      source: "ai_interpretation" as const,
    };
    return NextResponse.json({ case: base, deadline, officialStatus, officialStatusRaw, aiExplanation, response: null });
  } catch (error) {
    if (error instanceof AiConfigurationError) {
      return NextResponse.json({ error: "Guidance isn't available right now. Please try again shortly." }, { status: 503 });
    }
    if (error instanceof AiServiceError) {
      // Fail soft — the official status is still real and useful even
      // if the plain-language explanation call failed.
      return NextResponse.json({ case: base, deadline, officialStatus, officialStatusRaw, aiExplanation: null, response: null });
    }
    throw error;
  }
}