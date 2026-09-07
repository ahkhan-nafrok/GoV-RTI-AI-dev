"use client";

import { useRouter } from "next/navigation";
import { OfficialSourceCard } from "@/components/ui";
import { getAuthorityById } from "@/lib/authorities/search";
import { getDocumentChecklist } from "@/lib/content/document-checklists";
import type { JourneyState } from "./types";

/**
 * REDESIGN PASS: "Continue to file" now uses gradient-cta-btn instead
 * of a flat bg-navy/hover:bg-navy-hover pair. No other change — same
 * read-only recap, same redirect target.
 */
export function HandoffStep({ state }: { state: JourneyState }) {
  const router = useRouter();
  if (!state.selectedAuthority || !state.journeyId) return null;

  const authority = getAuthorityById(state.selectedAuthority.authorityId);
  const checklist = getDocumentChecklist(state.selectedAuthority.authorityId);

  return (
    <section className="space-y-5">
      <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">You&apos;re about to file an RTI</h2>

      <OfficialSourceCard>
        <p className="font-semibold text-[color:var(--color-ink)]">Your concern</p>
        <p className="mt-1">{state.rawProblem}</p>
      </OfficialSourceCard>

      <OfficialSourceCard>
        <p className="font-semibold text-[color:var(--color-ink)]">Selected office</p>
        <p className="mt-1">{authority?.name ?? state.selectedAuthority.authorityId}</p>
        <p className="mt-1 text-[color:var(--color-ink-faint)]">{authority?.ministry}</p>
      </OfficialSourceCard>

      <OfficialSourceCard>
        <p className="font-semibold text-[color:var(--color-ink)]">You may want to have ready</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          {checklist.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </OfficialSourceCard>

      <p className="text-sm text-[color:var(--color-ink-soft)]">
        Nothing has been filed yet. The next step takes you to the filing form, where you&apos;ll sign in and write
        your own request in your own words — we don&apos;t write it for you.
      </p>

      <button
        type="button"
        onClick={() => router.push(`/file-rti?journeyId=${encodeURIComponent(state.journeyId!)}`)}
        className="gradient-cta-btn rounded-full px-6 py-3 font-semibold text-white transition-colors"
      >
        Continue to file
      </button>
    </section>
  );
}