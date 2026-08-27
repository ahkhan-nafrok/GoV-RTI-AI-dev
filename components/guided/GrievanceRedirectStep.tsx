"use client";

import Link from "next/link";
import type { Dispatch } from "react";
import { AIInterpretationCard, OfficialSourceCard } from "@/components/ui";
import { getChannelByCategory } from "@/lib/grievance-channels/search";
import { guidedCopy } from "@/lib/content/guided-copy";
import type { JourneyState, JourneyAction } from "./types";

export function GrievanceRedirectStep({
  state,
  dispatch,
  onRestart,
}: {
  state: JourneyState;
  dispatch: Dispatch<JourneyAction>;
  onRestart: () => void;
}) {
  const suitability = state.suitability;
  if (!suitability) return null;

  const isGrievance = suitability.verdict === "not_rti_grievance";
  const channel = isGrievance ? getChannelByCategory(suitability.grievanceCategory) : null;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">{guidedCopy.grievanceRedirect.heading}</h2>
        <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">{guidedCopy.grievanceRedirect.subheading}</p>
      </div>

      <AIInterpretationCard>
        <p>{suitability.reasoningSummary}</p>
      </AIInterpretationCard>

      {channel && (
        <OfficialSourceCard>
          <p className="text-base font-semibold text-[color:var(--color-ink)]">{channel.label}</p>
          <p className="mt-2">{channel.description}</p>
          <p className="mt-3">
            <span className="font-semibold">{guidedCopy.grievanceRedirect.whereToGoLabel}: </span>
            {channel.whereToGo}
          </p>
          {channel.url && (
            <a
              href={channel.url}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-block rounded-full bg-[color:var(--color-navy)] px-4 py-2 text-sm font-semibold text-white hover:bg-[color:var(--color-navy-hover)]"
            >
              {guidedCopy.grievanceRedirect.visitLinkLabel}
            </a>
          )}
        </OfficialSourceCard>
      )}

      {!isGrievance && (
        <OfficialSourceCard>
          <p>
            If you're not sure where this belongs, our support team can help you figure out the right next step.
          </p>
          <Link
            href="/contact-us"
            className="mt-3 inline-block rounded-full bg-[color:var(--color-navy)] px-4 py-2 text-sm font-semibold text-white hover:bg-[color:var(--color-navy-hover)]"
          >
            Get help
          </Link>
        </OfficialSourceCard>
      )}

      <section className="rounded-xl border border-dashed border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5">
        <h3 className="font-semibold text-[color:var(--color-ink)]">{guidedCopy.grievanceRedirect.narrowerOfferHeading}</h3>
        <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">{guidedCopy.grievanceRedirect.narrowerOfferBody}</p>
        <button
          type="button"
          onClick={() => dispatch({ type: "GO_TO_STAGE", stage: "intake" })}
          className="mt-3 rounded-full border border-[color:var(--color-navy)] px-4 py-2 text-sm font-semibold text-[color:var(--color-navy)] hover:bg-[color:var(--color-navy-soft)]"
        >
          {guidedCopy.grievanceRedirect.narrowerOfferCta}
        </button>
      </section>

      <button type="button" onClick={onRestart} className="text-sm font-semibold text-[color:var(--color-ink-faint)] underline">
        {guidedCopy.grievanceRedirect.returnHome}
      </button>
    </section>
  );
}