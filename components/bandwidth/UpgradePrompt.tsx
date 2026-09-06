"use client";

/**
 * components/bandwidth/UpgradePrompt.tsx
 *
 * The "Better connection detected — switch to Rich UI?" popup from
 * DUAL_UI_BANDWIDTH_ENGINE.md §3.2. Deliberately plain — no motion
 * library, no shadows beyond what globals.css's shared tokens already
 * provide — since this can render WHILE the citizen is in Light mode,
 * and per spec Light mode carries zero motion regardless.
 *
 * Mount this once, near the root (e.g. inside AppShell in
 * components/site-shell.tsx), alongside useBandwidthMode(). It renders
 * nothing when promptOpen is false.
 */

import { useBandwidthMode } from "@/lib/bandwidth/useBandwidthMode";

export function UpgradePrompt() {
  const { promptOpen, acceptUpgrade, declineUpgrade } = useBandwidthMode();

  if (!promptOpen) return null;

  return (
    <div
      role="alertdialog"
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-sm flex-col gap-3 rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-4 shadow-lg sm:inset-x-auto sm:right-4"
    >
      <p className="text-sm font-semibold text-[color:var(--color-ink)]">
        Better connection detected
      </p>
      <p className="text-sm leading-5 text-[color:var(--color-ink-soft)]">
        Switch to the richer experience?
      </p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={declineUpgrade}
          className="rounded-full border border-[color:var(--color-border-warm)] px-4 py-2 text-xs font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
        >
          Stay Light
        </button>
        <button
          type="button"
          onClick={acceptUpgrade}
          className="rounded-full bg-[color:var(--color-navy)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)]"
        >
          Switch
        </button>
      </div>
    </div>
  );
}
