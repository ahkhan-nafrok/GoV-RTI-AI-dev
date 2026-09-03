"use client";

import type { Dispatch } from "react";
import { AIInterpretationCard, OfficialSourceCard } from "@/components/ui";
import { getChannelByCategory } from "@/lib/grievance-channels/search";
import type { JourneyState, JourneyAction } from "./types";

/**
 * Merges the old SuitabilityStep + GrievanceRedirectStep into one
 * screen, two boxes — built entirely from the SuitabilityResult Call 1
 * already returns (verdict, reasoningSummary, informationNeeds,
 * grievanceCategory). No new AI call.
 *
 * Box 1 — what we understood, and whether RTI fits.
 * Box 2 — what to do about it. If RTI fits: the information-needs
 * checklist + "Let's file RTI". If not: the real grievance channel +
 * a "Still file RTI" override — same escape-hatch concept the old
 * GrievanceRedirectStep had, now a single explicit, logged override
 * button instead of a link. The hard branch itself still lives in
 * lib/services/requestService.ts's startJourney() — this button only
 * ever calls CONTINUE_TO_AUTHORITY, same as the valid path; it never
 * bypasses the server-side check.
 */
export function AssessmentStep({
  state,
  dispatch,
}: {
  state: JourneyState;
  dispatch: Dispatch<JourneyAction>;
}) {
  if (!state.suitability) return null;
  const { verdict, reasoningSummary, informationNeeds, grievanceCategory } = state.suitability;
  const isValid = state.rtiApplicable;
  const channel = !isValid ? getChannelByCategory(grievanceCategory) : null;

  function proceedToAuthority(overridden: boolean) {
    if (overridden) {
      console.info("Citizen overrode a not-applicable RTI verdict and chose to continue anyway.", {
        journeyId: state.journeyId,
      });
    }
    dispatch({ type: "CONTINUE_TO_AUTHORITY" });
  }

  return (
    <section className="space-y-5">
      {/* Box 1 — what we understood */}
      <div>
        <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">Here&apos;s what we understood</h2>
        <div className="mt-3">
          <AIInterpretationCard>
            <p>{reasoningSummary}</p>
            <p className="mt-3 font-semibold text-[color:var(--color-ink)]">
              {isValid ? "This looks like something an information request can help with." : "This isn't a fit for an information request."}
            </p>
          </AIInterpretationCard>
        </div>
      </div>

      {/* Box 2 — what to do about it */}
      <section className="rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5">
        {isValid ? (
          <>
            <h2 className="font-semibold text-[color:var(--color-ink)]">What you can ask for</h2>
            {informationNeeds.length > 0 && (
              <ul className="mt-3 space-y-2 pl-1 text-sm text-[color:var(--color-ink-soft)]">
                {informationNeeds.map((need) => (
                  <li key={need} className="flex gap-2">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[color:var(--color-saffron)]" aria-hidden="true" />
                    {need}
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => proceedToAuthority(false)}
              className="mt-5 rounded-full bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)]"
            >
              Let&apos;s file RTI
            </button>
          </>
        ) : (
          <>
            <h2 className="font-semibold text-[color:var(--color-ink)]">
              {verdict === "not_rti_grievance" ? "This goes here instead" : "A better place to start"}
            </h2>
            {channel && (
              <OfficialSourceCard>
                <p className="text-base font-semibold text-[color:var(--color-ink)]">{channel.label}</p>
                <p className="mt-2">{channel.description}</p>
                <p className="mt-3">
                  <span className="font-semibold">What to do: </span>
                  {channel.whereToGo}
                </p>
                {channel.url && (
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block rounded-full bg-[color:var(--color-navy)] px-4 py-2 text-sm font-semibold text-white hover:bg-[color:var(--color-navy-hover)]"
                  >
                    Open this channel
                  </a>
                )}
              </OfficialSourceCard>
            )}
            <p className="mt-4 text-sm text-[color:var(--color-ink-soft)]">
              If part of what you want is still a recorded fact — a status, a date, a copy of a decision — you can
              still continue with an information request for that narrower piece.
            </p>
            <button
              type="button"
              onClick={() => proceedToAuthority(true)}
              className="mt-4 rounded-full border border-[color:var(--color-navy)] px-5 py-3 font-semibold text-[color:var(--color-navy)] transition-colors hover:bg-[color:var(--color-navy-soft)]"
            >
              Still file RTI
            </button>
          </>
        )}
      </section>

      <button
        type="button"
        onClick={() => dispatch({ type: "RESTART_INTAKE" })}
        className="text-sm font-semibold text-[color:var(--color-ink-faint)] underline"
      >
        Start over
      </button>
    </section>
  );
}