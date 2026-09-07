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
 * REDESIGN PASS: the primary submit button now uses gradient-cta-btn
 * instead of a flat bg-navy/hover:bg-navy-hover pair. Everything else
 * — the demo-chip stagger animation from the earlier restyle pass,
 * the textarea, char counter — unchanged.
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

  text: "I applied for my passport renewal at the regional passport office around 45 days ago. I completed the application and submitted all the required documents, and the application was accepted without any issue. However, I still haven't received the renewed passport. The status has not clearly explained what is causing the delay, and I haven't received any communication telling me whether any verification or additional process is still pending. I want to know the current status of my application, what stage it is at, and the reason for the delay.",

  icon: IconPublicServices,
},

{
  label: "PF withdrawal stuck",

  text: "I submitted an online PF withdrawal claim through the EPFO portal more than two months ago. The claim was submitted successfully and initially appeared to be under processing, but it has remained pending for a long time without any clear explanation. I have checked the portal several times, but there has been no meaningful update about what is holding up the claim or whether any action is required from my side. I want to know the current status of my claim, which office or department is handling it, and the reason it has not been processed yet.",

  icon: IconPension,
},

{
  label: "Pension delayed",

  text: "My father has been receiving his pension regularly into his bank account, but for the last two months the pension has not been credited. There was no problem with the payments earlier, and we have not received any clear communication explaining why the payments have stopped. We have tried to find out whether there is any issue with his pension account or whether some verification is pending, but we have not been able to get a proper explanation. I want to know the official status of his pension payments, whether any payment has been released or withheld, and the reason for the delay.",

  icon: IconPension,
},

{
  label: "Road repair status",

  text: "The main road in our neighbourhood was reportedly approved for repair by the local authority last year after residents raised concerns about its poor condition. We were told that repair work would be carried out, but several months have passed and there has been no visible progress at the site. The road continues to have potholes and becomes difficult to use during the rainy season. I want to know whether the repair work was officially sanctioned, what the approved scope and estimated cost of the work are, whether a contractor has been appointed, and why the work has not started yet.",

  icon: IconRoad,
},

{
  label: "Scholarship not received",

  text: "I applied for a central government scholarship for my college fees about six months ago through the official scholarship portal. I submitted the required documents and completed the application process, but I have still not received the scholarship amount. The application status has not given me a clear explanation about what is happening, and I have not received any communication saying that my application was rejected or that additional documents are required. I want to know the current status of my application, whether it has been approved or rejected, whether the scholarship amount has been released, and if it has not been processed, what is causing the delay.",

  icon: IconEducation,
},

{
  label: "Water supply issue",

  text: "The water supply in our locality has become increasingly irregular over the past few months. Some days we receive water only for a short period, while on other days there is no supply at all. Residents have been discussing the issue and trying to find out whether there is a maintenance problem, a change in the official supply schedule, or some other reason for the disruption. I want to know which government department or local authority is responsible for supplying water to our area, what the officially approved supply schedule is, and whether there are any records or notices explaining the recent changes in supply.",

  icon: IconWater,
},

{
  label: "Service complaint (not RTI)",

  text: "My train was delayed by almost six hours last week, and during the delay there were very few announcements explaining what had happened or when the train would depart. The delay caused me significant inconvenience, so after reaching my destination I submitted a complaint to the railways asking about the issue and whether I was eligible for any refund or compensation. I have not received a response to the complaint yet, and I am mainly looking for someone to resolve the problem and process the refund or compensation that may be due to me.",

  icon: IconOther,
},

{
  label: "Vague ask (uncertain verdict)",

  text: "Something went wrong when I was dealing with a government office a few months ago, but I was never given a clear explanation of what happened. I submitted some documents and was expecting my case to be processed, but the matter did not proceed as I expected and I am still confused about what happened to my application. I don't know whether it was rejected, kept pending, transferred to another office, or simply not acted upon. I want to understand what happened to my case and find out what information the government office has about the way it was handled.",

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
          className="gradient-cta-btn inline-flex items-center gap-2 rounded-full px-5 py-3 font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-70"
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