"use client";

import type { Dispatch } from "react";
import { AIInterpretationCard } from "@/components/ui";
import { guidedCopy } from "@/lib/content/guided-copy";
import type { JourneyState, JourneyAction } from "./types";

/**
 * Only rendered when suitability.verdict is "rti_appropriate" or
 * "uncertain" — the reducer already routed "not_rti_grievance" and
 * "not_rti_other" straight to grievance_redirect on SUITABILITY_RESOLVED
 * (see types.ts). This component doesn't need to branch on verdict
 * itself; if it's rendering, RTI is applicable.
 *
 * "uncertain" isn't special-cased in the copy — the reasoningSummary
 * from the model already carries the hedging language (per its own
 * system prompt: "use 'uncertain' rather than forcing a confident
 * answer"), so it reads naturally either way without a second UI state.
 */
export function SuitabilityStep({
  state,
  dispatch,
}: {
  state: JourneyState;
  dispatch: Dispatch<JourneyAction>;
}) {
  if (!state.suitability) return null;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">{guidedCopy.suitability.reflectingHeading}</h2>
        <div className="mt-3">
          <AIInterpretationCard>
            <p>{state.suitability.reasoningSummary}</p>
          </AIInterpretationCard>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-950">{guidedCopy.suitability.fitHeading}</h2>
        <p className="mt-2 text-sm text-slate-600">{guidedCopy.suitability.fitBody}</p>
        {state.suitability.informationNeeds.length > 0 && (
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-700">
            {state.suitability.informationNeeds.map((need) => (
              <li key={need}>{need}</li>
            ))}
          </ul>
        )}
      </section>

      <button
        type="button"
        onClick={() => dispatch({ type: "CONTINUE_TO_AUTHORITY" })}
        className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white"
      >
        {guidedCopy.suitability.continueToInfoNeeds}
      </button>
    </section>
  );
}