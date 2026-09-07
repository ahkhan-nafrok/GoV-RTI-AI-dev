"use client";

/**
 * components/onboarding/HackathonDisclosureCard.tsx
 *
 * Compliance disclosure for hackathon judges — NOT a product
 * onboarding tutorial. Shows on every fresh page load (component
 * mount), site-wide. No localStorage/sessionStorage dismiss-forever:
 * this is disclosure content a judge should see whenever they land on
 * the site fresh, not something that silently stops appearing after
 * their first visit. Client-side navigation via <Link> won't
 * re-trigger it (this lives in the root layout, which persists across
 * route changes in the App Router) — only a full reload/fresh load
 * shows it again, which is the correct behavior for this use case.
 *
 * Renders regardless of data-mode (Rich/Light) — this is compliance
 * content, not a visual-richness feature, so it must always be
 * visible. .modal-pop's entrance animation already no-ops correctly
 * in Light per the existing global animation-duration override, no
 * extra gating needed.
 *
 * The "independent hackathon prototype, not affiliated with or
 * endorsed by any government body" line isn't optional flourish — the
 * rules provided explicitly require the build to be clearly labeled
 * as independent, so it's included as a compliance requirement, not a
 * design choice.
 */

import { useEffect, useState } from "react";
import { IconShield } from "@/components/home/icons";

function IconClose(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={props.className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function HackathonDisclosureCard() {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="onboarding-overlay fixed inset-0 z-[500] flex items-center justify-center overflow-y-auto p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hackathon-disclosure-title"
        className="modal-pop surface-shadow relative w-full max-w-lg rounded-[1.75rem] border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 sm:p-8"
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="interactive-lift absolute right-4 top-4 grid size-8 place-items-center rounded-full text-[color:var(--color-ink-faint)] hover:bg-[color:var(--color-paper)] hover:text-[color:var(--color-ink)]"
        >
          <IconClose className="size-4" />
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--color-navy-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[color:var(--color-navy)]">
          Hackathon Project
        </span>

        <h2
          id="hackathon-disclosure-title"
          className="mt-3 text-xl font-bold leading-tight tracking-tight text-[color:var(--color-ink)] sm:text-2xl"
        >
          Buildwhatmovesindai Hackathon Project
        </h2>

        {/* Highlighted compliance statement */}
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-[color:var(--color-ashoka-soft)] p-4">
          <IconShield className="mt-0.5 size-5 shrink-0 text-[color:var(--color-ashoka)]" />
          <p className="text-sm font-semibold leading-6 text-[color:var(--color-ink)]">
            We are not using any copyrighted Government official logos, or anyone else&apos;s code or design.
            Built and followed all hackathon guidelines.
          </p>
        </div>

        {/* Non-highlighted tech disclosure */}
        <p className="mt-4 text-sm leading-6 text-[color:var(--color-ink-soft)]">
          This prototype uses Codex for architecture and OpenAI&apos;s GPT-5.4-nano for AI interpretation.
        </p>

        {/* Required-by-rules independence disclaimer */}
        <p className="mt-4 text-xs leading-5 text-[color:var(--color-ink-faint)]">
          This is an independent hackathon prototype. It is not affiliated with, endorsed by, or built on
          the infrastructure of any government body or the official RTI portal.
        </p>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="gradient-cta-btn interactive-lift mt-6 w-full rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-colors sm:w-auto"
        >
          Got it
        </button>
      </div>
    </div>
  );
}