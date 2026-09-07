"use client";

/**
 * components/home/ask-suchi-widget.tsx
 *
 * Homepage-only floating button + quick-link panel — NOT a real
 * chatbot, just a fast path to the same destinations already in
 * SiteHeader's nav. Deliberately not wired to any AI/chat backend;
 * that's a much bigger feature than what was asked for here.
 *
 * Mounted only in app/page.tsx (not app/layout.tsx) — that's what
 * makes this homepage-only. No pathname check needed, no extra
 * complexity: it simply isn't rendered anywhere else.
 *
 * Links come from primaryLinks, exported from site-shell.tsx — same
 * array SiteHeader's nav already maps over. Two link lists hardcoded
 * separately would drift out of sync the first time a route is added
 * or renamed; importing the one source avoids that entirely.
 *
 * Avatar: a simple SVG placeholder in brand navy/saffron, NOT the
 * illustrated character from the reference screenshot — that asset
 * wasn't provided. Swap the <svg> below for an <Image src="/suchi.png" />
 * once you have the real illustration; everything else (button shape,
 * panel, links) stays the same.
 */

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { primaryLinks } from "@/components/site-shell";

function SuchiAvatar() {
  return (
    <svg viewBox="0 0 40 40" className="size-9 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="var(--color-flag-saffron)" opacity="0.18" />
      <circle cx="20" cy="20" r="15.5" fill="var(--color-navy)" />
      <circle cx="20" cy="16.5" r="5" fill="#ffffff" />
      <path
        d="M9 32c1.6-6 6-9.5 11-9.5s9.4 3.5 11 9.5"
        fill="#ffffff"
      />
    </svg>
  );
}

function IconClose(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={props.className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function IconChevron(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={props.className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export function AskSuchiWidget() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  return (
    <div ref={containerRef} className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          role="menu"
          aria-label="Ask Suchi quick links"
          className="modal-pop w-72 max-w-[calc(100vw-3rem)] rounded-[1.5rem] border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-4 surface-shadow"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <SuchiAvatar />
              <div>
                <p className="text-sm font-semibold text-[color:var(--color-ink)]">Ask Guidance</p>
                <p className="text-xs text-[color:var(--color-ink-faint)]">Where would you like to go?</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="interactive-lift grid size-7 shrink-0 place-items-center rounded-full text-[color:var(--color-ink-faint)] hover:bg-[color:var(--color-paper)] hover:text-[color:var(--color-ink)]"
            >
              <IconClose className="size-4" />
            </button>
          </div>

          <div className="mt-3 grid gap-1 border-t border-[color:var(--color-border-warm)] pt-3">
            {primaryLinks.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                role="menuitem"
                className="interactive-lift flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-[color:var(--color-ink-soft)] transition-colors hover:bg-[color:var(--color-navy-soft)] hover:text-[color:var(--color-navy)]"
              >
                {label}
                <IconChevron className="size-4 opacity-50" />
              </Link>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="gradient-cta-btn interactive-lift flex items-center gap-2.5 rounded-full py-2 pl-2 pr-4 text-sm font-semibold text-white surface-shadow"
      >
        <SuchiAvatar />
        Ask Guidance
      </button>
    </div>
  );
}