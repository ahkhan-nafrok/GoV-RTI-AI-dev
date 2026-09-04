"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OfficialSiteShell } from "@/components/official/site-shell";
import { ErrorState } from "@/components/ui";
import { IconCheck } from "@/components/home/icons";

type Gate = { regNo: string; submissionId?: string };
type FormBridge = { name: string; address: string; isBpl: "yes" | "no"; appealText: string; fileName: string | null };

/**
 * REWRITTEN — FIX (P2 / AUDIT.md). Previously generated a registration
 * number with Math.random() on every mount and persisted nothing — the
 * appeal itself never touched the database, even though the GATE step
 * (verifying which RTI filing you're appealing) was already real. Now
 * POSTs to /api/appeal/submit, which writes a real `appeals` row.
 * Idempotent: a refresh re-POSTs the same submissionId and gets back
 * the same registration number instead of minting a new one.
 */
export default function AppealConfirmation() {
  const router = useRouter();
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "done"; regNo: string; registrationNumber: string }
  >({ status: "loading" });

  useEffect(() => {
    const rawGate = sessionStorage.getItem("rti-appeal-gate");
    const rawForm = sessionStorage.getItem("rti-appeal-form");
    if (!rawGate || !rawForm) {
      router.replace("/submit-first-appeal");
      return;
    }
    const gate = JSON.parse(rawGate) as Gate;
    const form = JSON.parse(rawForm) as FormBridge;

    if (!gate.submissionId) {
      // Gate was set without a real submission reference — fail safe
      // rather than submit against nothing. The normal flow
      // (appeal-gate-client.tsx) and the fixed Judge skip button both
      // always set this; only a stale/manually-edited sessionStorage
      // value should ever land here.
      setState({
        status: "error",
        message: "We couldn't identify which RTI application this appeal is against. Please start again.",
      });
      return;
    }

    fetch("/api/appeal/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        submissionId: gate.submissionId,
        applicantName: form.name,
        applicantAddress: form.address,
        isBpl: form.isBpl === "yes",
        appealText: form.appealText,
        fileName: form.fileName,
      }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401) {
          router.replace(`/login?returnTo=${encodeURIComponent("/submit-first-appeal")}`);
          return;
        }
        if (!res.ok) {
          setState({ status: "error", message: json.error ?? "We couldn't file this appeal. Please try again." });
          return;
        }
        setState({ status: "done", regNo: gate.regNo, registrationNumber: json.registrationNumber });
        sessionStorage.removeItem("rti-appeal-form");
        sessionStorage.removeItem("rti-appeal-payment");
      })
      .catch(() => setState({ status: "error", message: "We couldn't file this appeal. Please try again." }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state.status === "loading") {
    return (
      <OfficialSiteShell>
        <p className="text-center text-sm text-[color:var(--color-ink-soft)]">Filing your appeal…</p>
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
          Appeal Submitted Successfully
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[color:var(--color-ink-soft)]">
          Your First Appeal against RTI Request Registration No.{" "}
          <strong className="text-[color:var(--color-ink)]">{state.regNo}</strong> has been registered.
        </p>

        <div className="mx-auto mt-6 max-w-xs rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-6 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[color:var(--color-ink-faint)]">
            Appeal Registration Number
          </p>
          <p className="font-mono-num mt-1.5 text-xl font-bold tracking-wide text-[color:var(--color-navy)]">
            {state.registrationNumber}
          </p>
        </div>

        <p className="mx-auto mt-5 max-w-md text-xs leading-5 text-[color:var(--color-ink-faint)]">
          This is a demo record — nothing has actually been submitted to the Government of India. Please quote
          this number for all future correspondence and status tracking.
        </p>
      </div>

      <div className="mx-auto mt-6 max-w-md rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-5 py-4 text-left text-sm leading-6 text-[color:var(--color-ink-soft)]">
        <p className="font-semibold text-[color:var(--color-ink)]">What happens next</p>
        <p className="mt-1.5">
          A First Appeal is reviewed by the First Appellate Authority (FAA) at the same office, typically within
          30–45 days. If you&apos;re still not satisfied after that, the next step is a Second Appeal to the
          Central Information Commission (CIC) — this application doesn&apos;t handle that step, but it&apos;s
          worth knowing it exists.
        </p>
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