"use client";

import type { Dispatch } from "react";
import { OfficialSourceCard, AIInterpretationCard, AIRecommendationCard } from "@/components/ui";
import { guidedCopy } from "@/lib/content/guided-copy";
import type { JourneyState, JourneyAction } from "./types";

export function StatusResponseStep({
  state,
  dispatch,
}: {
  state: JourneyState;
  dispatch: Dispatch<JourneyAction>;
}) {
  return (
    <section className="space-y-5">
      {state.statusExplanation && (
        <div>
          <h2 className="text-lg font-semibold text-slate-950">{guidedCopy.statusResponse.statusHeading}</h2>
          <div className="mt-3 space-y-3">
            <OfficialSourceCard>
              <p className="font-semibold">REQUEST TRANSFERRED TO OTHER PUBLIC AUTHORITY</p>
            </OfficialSourceCard>
            <AIInterpretationCard>
              <p>{state.statusExplanation.explanation}</p>
              <p className="mt-2">{state.statusExplanation.whatToDoNow}</p>
            </AIInterpretationCard>
          </div>
        </div>
      )}

      {state.responseAnalysis && (
        <div>
          <h2 className="text-lg font-semibold text-slate-950">{guidedCopy.statusResponse.responseHeading}</h2>
          <div className="mt-3 space-y-3">
            <OfficialSourceCard>
              <p className="font-semibold">OFFICIAL RESPONSE (SIMULATED)</p>
              <p className="mt-2">
                Your application is currently under police verification. No further records are available
                at this time.
              </p>
            </OfficialSourceCard>
            <AIInterpretationCard>
              <p className="font-semibold text-slate-900">{guidedCopy.statusResponse.perQuestionHeading}</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                {state.responseAnalysis.perQuestion.map((item) => (
                  <li key={item.questionId}>
                    <strong>{item.outcome.replaceAll("_", " ")}:</strong> {item.explanation}
                  </li>
                ))}
              </ul>
              <p className="mt-3">{state.responseAnalysis.overallAssessment}</p>
            </AIInterpretationCard>
            <AIRecommendationCard>
              <p className="font-semibold text-slate-900">{guidedCopy.statusResponse.nextActionHeading}</p>
              <p className="mt-1">{state.responseAnalysis.nextActionExplanation}</p>
            </AIRecommendationCard>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => dispatch({ type: "GO_TO_STAGE", stage: "handoff" })}
        className="text-sm font-semibold text-slate-500 underline"
      >
        {guidedCopy.shared.back}
      </button>
    </section>
  );
}