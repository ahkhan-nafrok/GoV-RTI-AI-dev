"use client";

import { useState, type Dispatch } from "react";
import { ReassuranceBanner } from "./shared/ReassuranceBanner";
import { StageError } from "./shared/StageError";
import { LoadingButtonLabel } from "@/components/ui";
import { guidedCopy } from "@/lib/content/guided-copy";
import type { JourneyState, JourneyAction } from "./types";
import type { SuitabilityResult } from "@/lib/validation/schema";

type SuitabilityResponse =
  | { journeyId: string; suitability: SuitabilityResult; rtiApplicable: true }
  | { journeyId: string; suitability: SuitabilityResult; rtiApplicable: false };

export function IntakeStep({
  state,
  dispatch,
}: {
  state: JourneyState;
  dispatch: Dispatch<JourneyAction>;
}) {
  const [localValue, setLocalValue] = useState(state.rawProblem);
  const [validationMessage, setValidationMessage] = useState("");

  async function begin() {
    if (!localValue.trim()) {
      setValidationMessage("Describe the situation before continuing.");
      return;
    }
    setValidationMessage("");
    dispatch({ type: "SET_RAW_PROBLEM", value: localValue });
    dispatch({ type: "LOADING_START" });

    try {
      const response = await fetch("/api/guided/suitability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawProblem: localValue }),
      });
      const json = (await response.json()) as SuitabilityResponse | { error: string };

      if (!response.ok || "error" in json) {
        const message = "error" in json ? json.error : guidedCopy.shared.genericError;
        dispatch({ type: "STAGE_ERROR", message });
        return;
      }

      dispatch({
        type: "SUITABILITY_RESOLVED",
        journeyId: json.journeyId,
        suitability: json.suitability,
        rtiApplicable: json.rtiApplicable,
      });
    } catch {
      dispatch({ type: "STAGE_ERROR", message: guidedCopy.shared.genericError });
    }
  }

  return (
    <section className="rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 shadow-sm">
      <ReassuranceBanner />

      <label htmlFor="problem" className="text-lg font-semibold text-[color:var(--color-ink)]">
        {guidedCopy.intake.heading}
      </label>
      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">{guidedCopy.intake.subheading}</p>

      <textarea
        id="problem"
        value={localValue}
        onChange={(event) => setLocalValue(event.target.value)}
        maxLength={2000}
        rows={6}
        placeholder={guidedCopy.intake.placeholder}
        className="mt-4 w-full rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-3 text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
      />
      {validationMessage && <p className="mt-2 text-sm text-[color:var(--color-error)]">{validationMessage}</p>}

      {state.stageError && (
        <div className="mt-4">
          <StageError message={state.stageError} onRetry={begin} />
        </div>
      )}

      <div className="mt-4">
        <button
          type="button"
          onClick={begin}
          disabled={state.loading}
          className="rounded-full bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] disabled:hover:bg-[color:var(--color-navy)]"
        >
          {state.loading ? <LoadingButtonLabel label={guidedCopy.intake.loadingLabel} /> : guidedCopy.intake.ctaPrimary}
        </button>
      </div>
    </section>
  );
}