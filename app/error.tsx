"use client";

import { useEffect } from "react";

/**
 * NEW FILE. There was no error.tsx anywhere in app/, so any thrown
 * error in a Server Component or layout fell through to Next's default
 * (blank, context-free) error screen — one more source of "why is this
 * broken and I can't tell why."
 */
export default function GlobalError({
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
    <html lang="en">
      <body>
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-700">
            RTI Guidance
          </p>
          <h1 className="mt-3 text-2xl font-bold text-slate-950">
            Something went wrong.
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            We couldn&apos;t determine this confidently. This has been logged.
            Please try again.
          </p>
          <button
            onClick={reset}
            className="mt-6 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}