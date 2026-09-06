"use client";

import { useEffect, useState } from "react";
import { Spinner } from "@/components/ui";

/**
 * Never a bare spinner. Cycles through short, present-tense phrases
 * describing what's actually happening, so a 3-8s AI call doesn't read
 * as "broken". Purely presentational — takes no data from JourneyState
 * beyond what the caller already has (usually just `state.loading`).
 *
 * FIX (CODEBASE_AUDIT_AND_MIGRATION_PLAN.md §4/§6): shimmer animation
 * moved from inline style={{ animation: ... }} to the .shimmer-bar CSS
 * class (app/globals.css). Inline styles win specificity over the
 * [data-mode="light"] attribute-selector motion-kill rule, so as long
 * as this stayed inline, Light mode could never actually silence it.
 */
export function AIWorkingCard({ phrases }: { phrases: string[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (phrases.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % phrases.length), 1400);
    return () => clearInterval(timer);
  }, [phrases.length]);

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-5 py-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
        <Spinner className="size-4" />
      </span>
      <div className="flex-1">
        <p className="text-sm font-semibold text-[color:var(--color-ink)]">{phrases[index]}</p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-border-warm)]">
          <span className="shimmer-bar block h-full w-1/3 rounded-full bg-[color:var(--color-navy)]" />
        </div>
      </div>
    </div>
  );
}

/** Small inline version for in-place re-checks (e.g. debounced revalidation) that shouldn't take over the whole card. */
export function AIWorkingInline({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-2 text-sm font-medium text-[color:var(--color-accent-blue)]">
      <Spinner className="size-3.5" />
      {label}
    </p>
  );
}
