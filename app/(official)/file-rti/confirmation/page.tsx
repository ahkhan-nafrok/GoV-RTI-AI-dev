"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { OfficialSiteShell } from "@/components/official/site-shell";
import { ErrorState } from "@/components/ui";
import { IconCheck } from "@/components/home/icons";

type FormBridge = { journeyId: string; applicationText: string };

/**
 * Unlike submit-first-appeal's confirmation page — which only ever
 * generated a random reg-no client-side and never touched the DB —
 * this one actually calls POST /api/file-rti/submit, which is
 * session-gated server-side and writes a real submissions row via
 * fileRtiService.submitFiling(). Idempotent: a refresh of this page
 * re-POSTs the same journeyId/applicationText and gets back the same
 * registration number instead of minting a second one.
 */
function ConfirmationContent() {
  const router = useRouter();
  const params = useSearchParams();
  const journeyId = params.get("journeyId") ?? "";

  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "done"; registrationNumber: string }
  >({ status: "loading" });

  useEffect(() => {
    const raw = sessionStorage.getItem("rti-file-rti-form");
    if (!raw || !journeyId) {
      router.replace(`/file-rti?journeyId=${encodeURIComponent(journeyId)}`);
      return;
    }
    const form = JSON.parse(raw) as FormBridge;

    fetch("/api/file-rti/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ journeyId: form.journeyId, applicationText: form.applicationText }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401) {
          router.replace(`/login?returnTo=${encodeURIComponent(`/file-rti/confirmation?journeyId=${journeyId}`)}`);
          return;
        }
        if (!res.ok) {
          setState({ status: "error", message: json.error ?? "We couldn't file this. Please try again." });
          return;
        }
        setState({ status: "done", registrationNumber: json.registrationNumber });
        sessionStorage.removeItem("rti-file-rti-form");
        sessionStorage.removeItem("rti-file-rti-payment");
      })
      .catch(() => setState({ status: "error", message: "We couldn't file this. Please try again." }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journeyId]);

  if (state.status === "loading") {
    return (
      <OfficialSiteShell>
        <p className="text-center text-sm text-[color:var(--color-ink-soft)]">Filing your application…</p>
      </OfficialSiteShell>
    );
  }

  if (state.status === "error") {
    return (
      <OfficialSiteShell>
        <ErrorState>{state.message}</ErrorState>
      </OfficialSiteShell>
    );
  }

  return (
    <OfficialSiteShell>
      <div className="rounded-2xl border border-[color:var(--color-ashoka)]/20 bg-[color:var(--color-ashoka-soft)] p-8 text-center shadow-sm">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-[color:var(--color-ashoka)] text-white">
          <IconCheck className="size-7" />
        </span>
        <h2 className="mt-4 text-xl font-bold tracking-tight text-[color:var(--color-ink)]">
          RTI Application Filed
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[color:var(--color-ink-soft)]">
          This is a demo record — nothing has actually been submitted to the Government of India.
        </p>

        <div className="mx-auto mt-6 max-w-xs rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-6 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[color:var(--color-ink-faint)]">
            Reference Number
          </p>
          <p className="font-mono-num mt-1.5 text-xl font-bold tracking-wide text-[color:var(--color-navy)]">
            {state.registrationNumber}
          </p>
        </div>
      </div>

      <div className="mt-6 flex justify-center gap-3">
        <a
          href="/view-status"
          className="rounded-full border border-[color:var(--color-border-warm)] px-6 py-3 text-sm font-semibold text-[color:var(--color-navy)] no-underline transition-colors hover:border-[color:var(--color-navy)] hover:bg-[color:var(--color-navy-soft)]"
        >
          Track Status
        </a>
        <a
          href="/"
          className="rounded-full bg-[color:var(--color-navy)] px-6 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[color:var(--color-navy-hover)]"
        >
          Return Home
        </a>
      </div>
    </OfficialSiteShell>
  );
}

export default function FileRtiConfirmation() {
  return (
    <Suspense fallback={null}>
      <ConfirmationContent />
    </Suspense>
  );
}