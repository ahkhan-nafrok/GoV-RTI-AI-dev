"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Submit Request", href: "/submit-request" },
  { label: "Submit First Appeal", href: "/submit-first-appeal", active: true },
  { label: "View Status", href: "/view-status" },
  { label: "View History", href: "/view-history" },
  { label: "Login", href: "/login" },
  { label: "User Manual", href: "/user-manual" },
  { label: "Contact Us", href: "/contact-us" },
  { label: "FAQ", href: "/faq" },
];

function ChakraMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="20" cy="20" r="2.2" fill="currentColor" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x2 = 20 + 16 * Math.sin(angle);
        const y2 = 20 - 16 * Math.cos(angle);
        return <line key={i} x1="20" y1="20" x2={x2} y2={y2} stroke="currentColor" strokeWidth="1.1" />;
      })}
    </svg>
  );
}

/**
 * Judge-only shortcut. Skips the RTI Request Registration No. gate
 * (app/(official)/submit-first-appeal/page.tsx) and drops straight
 * into the appeal form.
 *
 * FIX: previously set sessionStorage's "rti-appeal-gate" with a fake
 * regNo and NO submissionId — harmless while the appeal confirmation
 * page just called Math.random() and wrote nothing to the DB, but a
 * real problem now that appeal submission is real (P2 fix,
 * appealLookupService.ts's submitAppeal() requires a submissionId that
 * actually belongs to the signed-in citizen). This now fetches the
 * citizen's real filings via /api/appeal/my-filings and uses the most
 * recent one — same data the normal (non-skip) gate flow already
 * shows as a pick-list. If not signed in, redirects to login first. If
 * signed in but no filings exist yet, sends the judge to file one
 * first rather than dead-ending on a submit that can never succeed.
 */
function JudgeSkipButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function skip() {
    setLoading(true);
    try {
      const res = await fetch("/api/appeal/my-filings");
      if (res.status === 401) {
        router.push(`/login?returnTo=${encodeURIComponent("/submit-first-appeal")}`);
        return;
      }
      const json = await res.json();
      const filing = json.filings?.[0];
      if (!filing) {
        // No real RTI filing to appeal against yet — send to file one
        // instead of setting up a gate that can never submit.
        router.push("/submit-request");
        return;
      }
      sessionStorage.setItem(
        "rti-appeal-gate",
        JSON.stringify({ regNo: filing.registrationNumber, submissionId: filing.submissionId }),
      );
      router.push("/submit-first-appeal/form");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={skip}
      disabled={loading}
      title="Skip the registration gate and go straight to the appeal form, using your most recent RTI filing"
      className="rounded-full border border-[color:var(--color-saffron)] bg-[color:var(--color-saffron-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[color:var(--color-saffron)] transition-colors hover:bg-[color:var(--color-saffron)] hover:text-white disabled:opacity-60"
    >
      {loading ? "Finding your filing…" : "Judges: Skip to form →"}
    </button>
  );
}

export function OfficialSiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[color:var(--color-paper)] text-[color:var(--color-ink)]">
      <div className="flex items-center justify-between border-b border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-4 py-1.5 text-xs text-[color:var(--color-ink-faint)] sm:px-8">
        <span className="flex items-center gap-1.5">
          Select Language:
          <button className="font-semibold text-[color:var(--color-navy)] underline underline-offset-2 hover:text-[color:var(--color-navy-hover)]">
            English
          </button>
          |
          <button className="font-semibold text-[color:var(--color-navy)] underline underline-offset-2 hover:text-[color:var(--color-navy-hover)]">
            Hindi
          </button>
        </span>
        <span className="flex gap-1">
          {["A+", "A", "A-"].map((size) => (
            <button
              key={size}
              className="rounded border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-1.5 py-0.5 text-xs font-semibold text-[color:var(--color-ink-soft)] hover:border-[color:var(--color-navy)]"
            >
              {size}
            </button>
          ))}
        </span>
      </div>

      <header className="relative overflow-hidden bg-[color:var(--color-navy)] px-4 py-5 text-white sm:px-8">
        <ChakraMark className="pointer-events-none absolute -right-6 -top-10 size-40 text-white opacity-[0.06]" />
        <div className="relative mx-auto flex max-w-5xl items-center gap-4">
          <ChakraMark className="size-11 shrink-0 text-white/90" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron-soft)]">
              Central Government of India
            </p>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight">RTI Online</h1>
            <p className="mt-0.5 text-xs text-white/70">
              Version 2.0 - An Initiative of Department of Personnel &amp; Training, Government of India
            </p>
          </div>
          <div className="ml-auto hidden text-right text-xs text-white/70 sm:block">
            {/* FIX (P7 / AUDIT.md): /public-authorities never existed
                in the route tree — this always 404'd. */}
            <a
              href="https://rtionline.gov.in/"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-white"
            >
              Public Authorities Available
            </a>
          </div>
        </div>
        <span className="tricolor-rule--full absolute inset-x-0 bottom-0" />
      </header>

      <nav className="border-b border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-4 py-2 sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-start gap-x-5 gap-y-1.5 text-sm font-medium">
          {NAV_LINKS.map((l) => (
            <span key={l.label} className={l.label === "Login" ? "flex flex-col items-start gap-1" : undefined}>
              <a
                href={l.href}
                className={
                  l.active
                    ? "relative py-1 font-semibold text-[color:var(--color-navy)]"
                    : "py-1 text-[color:var(--color-ink-soft)] transition-colors hover:text-[color:var(--color-navy)]"
                }
              >
                {l.label}
                {l.active && <span className="tricolor-rule absolute -bottom-1 left-0 w-full" />}
              </a>
              {l.label === "Login" && <JudgeSkipButton />}
            </span>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8">{children}</main>

      <footer className="mt-16 bg-[color:var(--color-navy)] px-4 py-6 text-center text-xs text-white/70 sm:px-8">
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <a href="/" className="underline underline-offset-2 hover:text-white">Home</a>
          <span aria-hidden>|</span>
          <a href="https://india.gov.in" className="underline underline-offset-2 hover:text-white">National Portal of India</a>
          <span aria-hidden>|</span>
          {/* FIX (P7 / AUDIT.md): /second-appeal never existed either. */}
          <a
            href="https://rtionline.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 hover:text-white"
          >
            Complaint &amp; Second Appeal to CIC
          </a>
          <span aria-hidden>|</span>
          <a href="/faq" className="underline underline-offset-2 hover:text-white">FAQ</a>
          <span aria-hidden>|</span>
          <a href="/policies" className="underline underline-offset-2 hover:text-white">Policy</a>
        </p>
        <p className="mt-3 text-white/50">
          Copyright (c) {new Date().getFullYear()}. All rights reserved. Website designed, developed and hosted by
          National Informatics Centre, New Delhi (replica for demonstration only).
        </p>
      </footer>
    </div>
  );
}