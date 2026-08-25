"use client";

import type { Dispatch } from "react";
import { OfficialSourceCard, AIRecommendationCard } from "@/components/ui";
import { guidedCopy } from "@/lib/content/guided-copy";
import type { JourneyState, JourneyAction } from "./types";

/**
 * Pure display + two optional preview actions — does NOT create the
 * submission itself (DraftAndCheckStep already did that before
 * transitioning here). This is the real screen replacing the temporary
 * bridge block that was in GuidedJourney.tsx directly.
 *
 * ASSUMPTION FLAGGED: I don't have your existing
 * app/api/guided/status/route.ts or app/api/guided/analyze-response/route.ts
 * — the README says both are "implemented and verified" and I haven't
 * touched lib/ai/statusInterpreter.ts, responseAnalyzer.ts, nextAction.ts,
 * or responseService.ts's recordStatus/processOfficialResponse, so they
 * should still work as originally built. But I'm guessing the exact
 * request body shape below from responseService.ts's function
 * signatures, not from the routes themselves. If the actual routes use
 * different field names or response envelopes, send them and I'll
 * correct this file — it's an easy, isolated fix if so.
 *
 * The synthetic status/response values below are fixed demo content
 * (same scenario the old component used) since there's no real portal
 * to poll — this is a preview of what the AI layer WOULD produce for
 * an official status/response, not a claim that one was received.
 */
export function HandoffStep({
  state,
  dispatch,
}: {
  state: JourneyState;
  dispatch: Dispatch<JourneyAction>;
}) {
  if (!state.submission) return null;

  async function explainStatus() {
    if (!state.submission) return;
    try {
      const response = await fetch("/api/guided/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: state.submission.submissionId,
          officialStatus: "transferred",
          officialStatusRaw: "REQUEST TRANSFERRED TO OTHER PUBLIC AUTHORITY",
        }),
      });
      const json = await response.json();
      if (response.ok && json.interpretation) {
        dispatch({
          type: "STATUS_EXPLAINED",
          explanation: json.interpretation.explanation,
          whatToDoNow: json.interpretation.whatToDoNow,
        });
      }
    } catch {
      // Preview action — a failure here doesn't block filing, so this
      // stays silent rather than surfacing a stage-blocking error for
      // an optional extra.
    }
  }

  async function analyzeResponsePreview() {
    if (!state.submission) return;
    try {
      const response = await fetch("/api/guided/analyze-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: state.submission.submissionId,
          questions: state.questions,
          responseText:
            "Your application is currently under police verification. No further records are available at this time.",
        }),
      });
      const json = await response.json();
      if (response.ok && json.analysis && json.nextAction) {
        dispatch({
          type: "RESPONSE_ANALYZED",
          overallAssessment: json.analysis.overallAssessment,
          perQuestion: json.analysis.perQuestion,
          nextActionExplanation: json.nextAction.explanation,
        });
      }
    } catch {
      // Same reasoning as explainStatus — optional preview, fails quietly.
    }
  }

  return (
    <section className="space-y-5">
      <h2 className="text-lg font-semibold text-slate-950">{guidedCopy.handoff.heading}</h2>

      <OfficialSourceCard>
        <p className="font-semibold text-slate-950">{guidedCopy.handoff.demoNoticeHeading}</p>
        <p className="mt-2">{guidedCopy.handoff.demoNoticeBody}</p>
        <p className="mt-3">
          <span className="font-semibold">{guidedCopy.handoff.registrationLabel}: </span>
          {state.submission.registrationNumber}
        </p>
      </OfficialSourceCard>

      <a
        href="https://rtionline.gov.in/"
        target="_blank"
        rel="noreferrer"
        className="inline-block rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white"
      >
        {guidedCopy.handoff.officialCta}
      </a>

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="button"
          onClick={explainStatus}
          disabled={Boolean(state.statusExplanation)}
          className="rounded-lg border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 disabled:opacity-60"
        >
          {state.statusExplanation ? "Status explained below" : guidedCopy.handoff.optionalStatusCta}
        </button>
        <button
          type="button"
          onClick={analyzeResponsePreview}
          disabled={Boolean(state.responseAnalysis)}
          className="rounded-lg border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 disabled:opacity-60"
        >
          {state.responseAnalysis ? "Response analyzed below" : guidedCopy.handoff.optionalResponseCta}
        </button>
      </div>

      {(state.statusExplanation || state.responseAnalysis) && (
        <button
          type="button"
          onClick={() => dispatch({ type: "GO_TO_STAGE", stage: "status_response" })}
          className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white"
        >
          View details
        </button>
      )}

      <AIRecommendationCard>
        <p>
          For an actual filing, use the official RTI Online portal above. Keep your reference number to
          track the application and understand any response you receive.
        </p>
      </AIRecommendationCard>
    </section>
  );
}