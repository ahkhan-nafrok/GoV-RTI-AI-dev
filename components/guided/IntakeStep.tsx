"use client";

import { useState, type Dispatch } from "react";
import { ReassuranceBanner } from "./shared/ReassuranceBanner";
import { StageError } from "./shared/StageError";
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
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <ReassuranceBanner />

      <label htmlFor="problem" className="text-lg font-semibold text-slate-950">
        {guidedCopy.intake.heading}
      </label>
      <p className="mt-2 text-sm text-slate-600">{guidedCopy.intake.subheading}</p>

      <textarea
        id="problem"
        value={localValue}
        onChange={(event) => setLocalValue(event.target.value)}
        maxLength={2000}
        rows={6}
        placeholder={guidedCopy.intake.placeholder}
        className="mt-4 w-full rounded-xl border border-slate-300 p-3 text-slate-900 outline-none ring-teal-600 focus:ring-2"
      />
      {validationMessage && <p className="mt-2 text-sm text-rose-700">{validationMessage}</p>}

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
          className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-60"
        >
          {state.loading ? guidedCopy.intake.loadingLabel : guidedCopy.intake.ctaPrimary}
        </button>
      </div>
    </section>
  );
}