"use client";

import { useEffect } from "react";

/**
 * NEW FILE — distinct from app/error.tsx. This one fires only when the
 * ROOT layout itself throws (a failure so fundamental that layout.tsx
 * never rendered), so it must supply its own <html>/<body> since
 * there's no outer shell left to render inside of. app/error.tsx
 * handles every other error and must NOT have these tags — see that
 * file's header comment.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled root-layout error", error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <div style={{ maxWidth: 480, margin: "6rem auto", padding: "0 1.5rem", textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Something went wrong.</h1>
          <p style={{ marginTop: "0.75rem", color: "#555" }}>
            This has been logged. Please try again.
          </p>
          <button
            onClick={reset}
            style={{ marginTop: "1.5rem", padding: "0.75rem 1.5rem", borderRadius: 999, background: "#10233F", color: "#fff", fontWeight: 600, border: "none", cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}