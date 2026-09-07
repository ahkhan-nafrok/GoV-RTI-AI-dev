import Link from "next/link";
import { IconArrow } from "./icons";

/**
 * NEW SECTION — the deadline "clock" from your reference. Real RTI Act
 * timelines (30-day reply, First Appeal, Second Appeal to CIC) — this
 * matches facts already stated elsewhere in the app (submit-first-
 * appeal's confirmation page, view-status's deemed-refusal copy), just
 * surfaced earlier as a homepage teaser.
 *
 * ASSUMPTION: "See the full flowchart" links to /user-manual, the
 * closest existing page — there's no dedicated flowchart page yet. Say
 * the word if you want an actual flowchart page/diagram built instead.
 */

const milestones = [
  { day: "Day 1", title: "You file", text: "₹10 fee, no reason needed. Free for BPL applicants." },
  { day: "30 days", title: "Reply due", text: "The authority must respond. Silence past this counts as a deemed refusal." },
  { day: "+30 days", title: "First appeal", text: "Free to file, reviewed by a senior officer in the same office." },
  { day: "+90 days", title: "Second appeal", text: "Goes to the Central Information Commission, outside the department." },
] as const;

export function RtiTimeline() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[color:var(--color-ink)] sm:text-3xl">
            The clock, once you&apos;ve filed
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[color:var(--color-ink-soft)]">
            Four dates decide whether a request gets answered or quietly lapses. These are the ones worth knowing.
          </p>
        </div>
        <Link
          href="/user-manual"
          className="interactive-lift inline-flex shrink-0 items-center gap-2 rounded-full border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-4 py-2.5 text-sm font-semibold text-[color:var(--color-ink)] transition-colors hover:border-[color:var(--color-navy)]"
        >
          See how the process works
          <IconArrow className="size-4" />
        </Link>
      </div>

      <ol className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {milestones.map((m, index) => (
          <li key={m.day} className="relative">
            {index < milestones.length - 1 && (
              <span
                aria-hidden
                className="absolute left-[calc(100%+0.5rem)] top-2 hidden h-px w-5 border-t border-dashed border-[color:var(--color-border-warm)] lg:block"
              />
            )}
            <p className="font-mono-num text-sm font-bold text-[color:var(--color-navy)]">{m.day}</p>
            <h3 className="mt-1 font-semibold text-[color:var(--color-ink)]">{m.title}</h3>
            <p className="mt-1 text-sm leading-6 text-[color:var(--color-ink-soft)]">{m.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}