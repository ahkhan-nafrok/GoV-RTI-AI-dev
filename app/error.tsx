"use client";

import { useEffect } from "react";

/**
 * FIX (P4 / AUDIT.md): this is a scoped error boundary — Next.js
 * renders it INSIDE the existing root layout (app/layout.tsx), which
 * already provides <html>/<body>. Nesting a second <html>/<body> here
 * produced invalid, duplicated DOM on every error below the root and
 * broke the header/nav that should stay visible around the error
 * message. Only app/global-error.tsx (a distinct file, for root-layout
 * failures specifically) is allowed to include <html>/<body> — this
 * file now returns a plain fragment that renders inside layout.tsx's
 * existing shell instead.
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled app error", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
        RTI Guidance
      </p>
      <h1 className="mt-3 text-2xl font-bold text-[color:var(--color-ink)]">
        Something went wrong.
      </h1>
      <p className="mt-3 text-sm leading-6 text-[color:var(--color-ink-soft)]">
        We couldn&apos;t determine this confidently. This has been logged.
        Please try again.
      </p>
      <button
        onClick={reset}
        className="mt-6 rounded-lg bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)]"
      >
        Try again
      </button>
    </div>
  );
}