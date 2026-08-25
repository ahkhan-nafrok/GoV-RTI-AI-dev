"use client";

import Link from "next/link";
import type { Dispatch } from "react";
import { AIInterpretationCard, OfficialSourceCard } from "@/components/ui";
import { getChannelByCategory } from "@/lib/grievance-channels/search";
import { guidedCopy } from "@/lib/content/guided-copy";
import type { JourneyState, JourneyAction } from "./types";

/**
 * Renders for BOTH non-RTI verdicts, per the requestService fix:
 *
 * - not_rti_grievance: resolves and shows a real channel via
 *   getChannelByCategory (deterministic, no AI call — the model already
 *   picked the category id back in the suitability call).
 * - not_rti_other: no channel to resolve (this verdict isn't a
 *   grievance, it's "not an information-seeking request for a different
 *   reason" — e.g. asking for an opinion or something outside any
 *   government authority's remit). Shows the reasoning and points to
 *   contact-us instead of a fabricated channel.
 *
 * Either way, this is never a dead end — see the "narrower request"
 * escape hatch at the bottom, which sends the citizen back to intake
 * with their original text still in the field, not a blank form.
 */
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
        <h2 className="text-lg font-semibold text-slate-950">{guidedCopy.grievanceRedirect.heading}</h2>
        <p className="mt-2 text-sm text-slate-600">{guidedCopy.grievanceRedirect.subheading}</p>
      </div>

      <AIInterpretationCard>
        <p>{suitability.reasoningSummary}</p>
      </AIInterpretationCard>

      {channel && (
        <OfficialSourceCard>
          <p className="text-base font-semibold text-slate-950">{channel.label}</p>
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
              className="mt-3 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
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
            className="mt-3 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Get help
          </Link>
        </OfficialSourceCard>
      )}

      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-5">
        <h3 className="font-semibold text-slate-950">{guidedCopy.grievanceRedirect.narrowerOfferHeading}</h3>
        <p className="mt-2 text-sm text-slate-600">{guidedCopy.grievanceRedirect.narrowerOfferBody}</p>
        <button
          type="button"
          onClick={() => dispatch({ type: "GO_TO_STAGE", stage: "intake" })}
          className="mt-3 rounded-lg border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800"
        >
          {guidedCopy.grievanceRedirect.narrowerOfferCta}
        </button>
      </section>

      <button type="button" onClick={onRestart} className="text-sm font-semibold text-slate-500 underline">
        {guidedCopy.grievanceRedirect.returnHome}
      </button>
    </section>
  );
}