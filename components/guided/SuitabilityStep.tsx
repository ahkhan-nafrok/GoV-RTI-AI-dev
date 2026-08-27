"use client";

import type { Dispatch } from "react";
import { AIInterpretationCard } from "@/components/ui";
import { guidedCopy } from "@/lib/content/guided-copy";
import type { JourneyState, JourneyAction } from "./types";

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
        <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">{guidedCopy.suitability.reflectingHeading}</h2>
        <div className="mt-3">
          <AIInterpretationCard>
            <p>{state.suitability.reasoningSummary}</p>
          </AIInterpretationCard>
        </div>
      </div>

      <section className="rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5">
        <h2 className="font-semibold text-[color:var(--color-ink)]">{guidedCopy.suitability.fitHeading}</h2>
        <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">{guidedCopy.suitability.fitBody}</p>
        {state.suitability.informationNeeds.length > 0 && (
          <ul className="mt-4 space-y-2 pl-1 text-sm text-[color:var(--color-ink-soft)]">
            {state.suitability.informationNeeds.map((need) => (
              <li key={need} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[color:var(--color-saffron)]" aria-hidden="true" />
                {need}
              </li>
            ))}
          </ul>
        )}
      </section>

      <button
        type="button"
        onClick={() => dispatch({ type: "CONTINUE_TO_AUTHORITY" })}
        className="rounded-full bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)]"
      >
        {guidedCopy.suitability.continueToInfoNeeds}
      </button>
    </section>
  );
}