"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconArrow, IconMessage } from "./icons";
import { MODE_CLASSES } from "@/components/ui";

const MAX_LENGTH = 500;

/**
 * RESTYLED (CODEBASE_AUDIT_AND_MIGRATION_PLAN.md §9 step 9 / §8): the
 * hardcoded shadow-[0_20px_45px_-30px_rgba(16,35,63,0.35)] previously
 * on this card meant it always had a shadow, in both Light and Rich —
 * exactly the "one attachment point" problem §4 flags. Swapped for
 * MODE_CLASSES.surfaceShadow, so this card now goes flat/bordered in
 * Light (per DUAL_UI_BANDWIDTH_ENGINE.md §2) and keeps its elevated
 * look only in Rich. No other change — same layout, same logic.
 */
export function RtiQueryCard() {
  const router = useRouter();
  const [value, setValue] = useState("");

  return (
    <div
      className={`rounded-[1.75rem] border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 sm:p-8 ${MODE_CLASSES.surfaceShadow}`}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconMessage className="size-5" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-[color:var(--color-ink)] sm:text-xl">
            What information are you looking for?
          </h2>
          <p className="mt-1 text-sm leading-6 text-[color:var(--color-ink-soft)]">
            Describe your issue in your own words. You don&apos;t need to know the department or rules.
          </p>
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="rti-query" className="sr-only">
          Describe what information you&apos;re looking for
        </label>
        <textarea
          id="rti-query"
          value={value}
          maxLength={MAX_LENGTH}
          onChange={(event) => setValue(event.target.value)}
          rows={4}
          placeholder="Example: I want to know why the road in my area has not been repaired even though the work was approved last year…"
          className="w-full resize-y rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-4 text-sm leading-6 text-[color:var(--color-ink)] placeholder:text-[color:var(--color-ink-faint)] focus-visible:border-[color:var(--color-navy)]"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-[color:var(--color-ink-faint)]">
            {value.length} / {MAX_LENGTH}
          </span>
          <button
            type="button"
            onClick={() => router.push("/submit-request")}
            className="inline-flex items-center gap-2 rounded-full bg-[color:var(--color-navy)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)]"
          >
            Get RTI Guidance
            <IconArrow className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}