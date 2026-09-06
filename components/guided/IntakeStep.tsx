"use client";

import React from "react";
import { useState, type Dispatch } from "react";
import type { SVGProps } from "react";

import { ReassuranceBanner } from "./shared/ReassuranceBanner";
import { StageError } from "./shared/StageError";
import { LoadingButtonLabel, MODE_CLASSES, demoChipStyle } from "@/components/ui";
import { guidedCopy } from "@/lib/content/guided-copy";
import { bandwidthEngine } from "@/lib/bandwidth/engine";

import {
  IconArrow,
  IconRoad,
  IconPension,
  IconEducation,
  IconWater,
  IconPublicServices,
  IconOther,
} from "@/components/home/icons";

import type { JourneyState, JourneyAction } from "./types";
import type { SuitabilityResult } from "@/lib/validation/schema";

/**
 * INSTRUMENTED — the suitability call is the first real AI round-trip
 * in the Guided flow. Logic unchanged.
 *
 * RESTYLED (CODEBASE_AUDIT_AND_MIGRATION_PLAN.md §8 — the demo-prompt
 * chip row flagged as "a good Rich-only motion candidate"): each chip
 * button now carries MODE_CLASSES.demoChip plus demoChipStyle(index),
 * which together give Rich mode a short staggered fade-in on mount and
 * leave Light mode showing every chip instantly with no motion at all
 * (see app/globals.css's .demo-chip for the mode-gated definition).
 * Nothing else about the chips changed — same click handler, same
 * text, same layout.
 */

type SuitabilityResponse =
  | {
      journeyId: string;
      suitability: SuitabilityResult;
      rtiApplicable: true;
    }
  | {
      journeyId: string;
      suitability: SuitabilityResult;
      rtiApplicable: false;
    };

const MAX_CHARS = 2000;

const DEMO_PROMPTS: {
  label: string;
  text: string;
  icon: (props: SVGProps<SVGSVGElement>) => React.JSX.Element;
}[] = [
  {
    label: "Passport delay",
    text: "I applied for my passport renewal at the regional passport office about 45 days ago, but I still haven't received it and no one has told me why it's delayed.",
    icon: IconPublicServices,
  },
  {
    label: "PF withdrawal stuck",
    text: "I submitted my PF withdrawal claim online over two months ago through the EPFO portal, but the status still shows pending and I haven't received any update or explanation.",
    icon: IconPension,
  },
  {
    label: "Pension delayed",
    text: "My father's pension has not been credited into his bank account for the last two months, even though it was being paid regularly before that, and no one has explained the delay.",
    icon: IconPension,
  },
  {
    label: "Road repair status",
    text: "The main road in our neighbourhood was approved for repair by the local authority last year, but the work still hasn't started and I want to understand what's holding it up.",
    icon: IconRoad,
  },
  {
    label: "Scholarship not received",
    text: "I applied for a central government scholarship for my college fees around six months ago, but I haven't received the amount or any update on where my application currently stands.",
    icon: IconEducation,
  },
  {
    label: "Water supply issue",
    text: "The water supply in our locality has become irregular over the past few months, and I want to know which department is responsible and what the official supply schedule is supposed to be.",
    icon: IconWater,
  },
  {
    label: "Service complaint (not RTI)",
    text: "My train was delayed by almost six hours last week with no announcement or explanation, and despite raising a complaint, I still haven't received a refund or any response from the railways.",
    icon: IconOther,
  },
  {
    label: "Vague ask (uncertain verdict)",
    text: "Something went wrong with how a government office handled my case a few months ago, and I still don't have a clear answer, so I want to understand what actually happened.",
    icon: IconOther,
  },
];

export function IntakeStep({
  state,
  dispatch,
}: {
  state: JourneyState;
  dispatch: Dispatch<JourneyAction>;
}) {
  const [localValue, setLocalValue] = useState(state.rawProblem);
  const [validationMessage, setValidationMessage] = useState("");

  const charsLeft = MAX_CHARS - localValue.length;
  const nearLimit = charsLeft <= MAX_CHARS * 0.1;

  async function begin() {
    if (!localValue.trim()) {
      setValidationMessage("Describe the situation before continuing.");
      return;
    }

    setValidationMessage("");

    dispatch({
      type: "SET_RAW_PROBLEM",
      value: localValue,
    });

    dispatch({
      type: "LOADING_START",
    });

    try {
      const { response } = await bandwidthEngine.measureFetch("/api/guided/suitability", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rawProblem: localValue,
        }),
      });

      const json = (await response.json()) as
        | SuitabilityResponse
        | { error: string };

      if (!response.ok || "error" in json) {
        const message =
          "error" in json
            ? json.error
            : guidedCopy.shared.genericError;

        dispatch({
          type: "STAGE_ERROR",
          message,
        });

        return;
      }

      dispatch({
        type: "SUITABILITY_RESOLVED",
        journeyId: json.journeyId,
        suitability: json.suitability,
        rtiApplicable: json.rtiApplicable,
      });
    } catch {
      dispatch({
        type: "STAGE_ERROR",
        message: guidedCopy.shared.genericError,
      });
    }
  }

  return (
    <section className={`rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 ${MODE_CLASSES.surfaceShadow}`}>
      <ReassuranceBanner />

      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor="problem"
          className="text-lg font-semibold text-[color:var(--color-ink)]"
        >
          {guidedCopy.intake.heading}
        </label>

        {localValue.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setLocalValue("");
              setValidationMessage("");
            }}
            className="shrink-0 text-xs font-semibold text-[color:var(--color-ink-faint)] underline underline-offset-2 hover:text-[color:var(--color-error)]"
          >
            Clear
          </button>
        )}
      </div>

      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
        {guidedCopy.intake.subheading}
      </p>

      <textarea
        id="problem"
        value={localValue}
        onChange={(event) => setLocalValue(event.target.value)}
        maxLength={MAX_CHARS}
        rows={6}
        placeholder={guidedCopy.intake.placeholder}
        className="mt-4 w-full rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-3 text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
      />

      <p
        className={`mt-1.5 text-xs ${
          nearLimit
            ? "font-semibold text-[color:var(--color-alert)]"
            : "text-[color:var(--color-ink-faint)]"
        }`}
      >
        {charsLeft} of {MAX_CHARS} characters remaining.
      </p>

      {validationMessage && (
        <p className="mt-2 text-sm text-[color:var(--color-error)]">
          {validationMessage}
        </p>
      )}

      <div className="mt-4">
        <p className="text-xs font-medium uppercase tracking-wide text-[color:var(--color-ink-soft)]">
          Try an example
        </p>

        <div className="mt-2 -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {DEMO_PROMPTS.map((demo, index) => {
            const Icon = demo.icon;

            return (
              <button
                key={demo.label}
                type="button"
                onClick={() => {
                  setLocalValue(demo.text);
                  setValidationMessage("");
                }}
                style={demoChipStyle(index)}
                className={`inline-flex shrink-0 snap-start items-center gap-1.5 rounded-full border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-1.5 text-xs font-medium text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)] ${MODE_CLASSES.demoChip}`}
              >
                <Icon className="size-3.5 shrink-0" />
                {demo.label}
              </button>
            );
          })}
        </div>
      </div>

      {state.stageError && (
        <div className="mt-4">
          <StageError
            message={state.stageError}
            onRetry={begin}
          />
        </div>
      )}

      <div className="mt-5">
        <button
          type="button"
          onClick={begin}
          disabled={state.loading}
          className="inline-flex items-center gap-2 rounded-full bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {state.loading ? (
            <LoadingButtonLabel label={guidedCopy.intake.loadingLabel} />
          ) : (
            <>
              {guidedCopy.intake.ctaPrimary}
              <IconArrow className="size-4" />
            </>
          )}
        </button>
      </div>
    </section>
  );
}