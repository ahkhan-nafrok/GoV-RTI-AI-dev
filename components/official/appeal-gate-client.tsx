"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconShield } from "@/components/home/icons";
import { bandwidthEngine } from "@/lib/bandwidth/engine";
import { MODE_CLASSES } from "@/components/ui";
type Filing = {
  submissionId: string;
  registrationNumber: string;
  authorityName: string;
  submittedAt: string;
};

/**
 * JudgeSkipButton — RELOCATED from components/official/site-shell.tsx
 * (CODEBASE_AUDIT_AND_MIGRATION_PLAN.md §3): this is a single-page
 * shortcut wired specifically to this gate, not a site-wide affordance,
 * so it belongs mounted locally here rather than in AppShell's global
 * header. Fetch logic and fallback behavior are unchanged from the
 * original — only where it's mounted changes.
 *
 * Skips the RTI Request Registration No. gate below and drops straight
 * into the appeal form, using the citizen's most recent real filing.
 */
function JudgeSkipButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function skip() {
  setLoading(true);
  try {
    const { response } = await bandwidthEngine.measureFetch("/api/appeal/my-filings");
    if (response.status === 401) {
      router.push(`/login?returnTo=${encodeURIComponent("/submit-first-appeal")}`);
      return;
    }
    const json = await response.json();
    const filing = json.filings?.[0];
    if (!filing) {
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
      className="rounded-full border border-[color:var(--color-saffron)] bg-[color:var(--color-saffron-soft)] px-2.5 py-1 text-[11px] font-semibold text-[color:var(--color-saffron)] transition-colors hover:bg-[color:var(--color-saffron)] hover:text-white disabled:opacity-60"
    >
      {loading ? "Finding your filing…" : "Judges: Skip to form →"}
    </button>
  );
}

/**
 * REWRITTEN per explicit decision: login already proves identity, so
 * email + captcha are dropped entirely — they verified nothing that
 * the session cookie doesn't already cover. Clicking a filing now
 * verifies and proceeds in one step, no retyping. Manual entry remains
 * as the only fallback (no filings shown, or citizen wants to type a
 * number directly) — still no email/captcha, just the reg-no itself,
 * checked server-side against this citizen's own filings.
 */
export function AppealGateClient({ citizenName, filings }: { citizenName: string; filings: Filing[] }) {
  const router = useRouter();
  const [manualRegNo, setManualRegNo] = useState("");
  const [verifying, setVerifying] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

async function verifyAndProceed(registrationNumber: string) {
  setError(null);
  setVerifying(registrationNumber);
  try {
    const { response } = await bandwidthEngine.measureFetch("/api/appeal/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registrationNumber }),
    });
    const json = await response.json();
    if (response.status === 401) {
      router.push(`/login?returnTo=${encodeURIComponent("/submit-first-appeal")}`);
      return;
    }
    if (!response.ok) {
      setError(json.error ?? "We couldn't verify that registration number. Please check it and try again.");
      return;
    }
    sessionStorage.setItem(
      "rti-appeal-gate",
      JSON.stringify({ regNo: json.filing.registrationNumber, submissionId: json.filing.submissionId }),
    );
    router.push("/submit-first-appeal/form");
  } finally {
    setVerifying(null);
  }
}
  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualRegNo.trim()) {
      setError("Enter a registration number.");
      return;
    }
    void verifyAndProceed(manualRegNo.trim());
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconShield className="size-5" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
              Signed in as {citizenName}
            </p>
            <JudgeSkipButton />
          </div>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">
            Online RTI First Appeal Form
          </h2>
        </div>
      </div>
      <p className="mt-4 text-sm leading-6 text-[color:var(--color-ink-soft)]">
        You&apos;re signed in, so we already know it&apos;s you — choose one of your filed RTI applications
        below, or enter a registration number manually.
      </p>

      {filings.length > 0 && (
        <div className="mt-5 grid gap-2.5">
          {filings.map((f) => {
            const isVerifying = verifying === f.registrationNumber;
            return (
              <button
                key={f.submissionId}
                type="button"
                onClick={() => verifyAndProceed(f.registrationNumber)}
                disabled={verifying !== null}
                className="rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-3.5 text-left text-sm transition-colors hover:border-[color:var(--color-navy)] disabled:opacity-60"
              >
                <p className="font-mono-num text-xs text-[color:var(--color-ink-faint)]">{f.registrationNumber}</p>
                <p className="mt-1 font-semibold text-[color:var(--color-ink)]">{f.authorityName}</p>
                {isVerifying && <p className="mt-1 text-xs font-semibold text-[color:var(--color-navy)]">Verifying…</p>}
              </button>
            );
          })}
        </div>
      )}

      {filings.length === 0 && (
        <p className="mt-4 rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-3.5 py-3 text-sm text-[color:var(--color-ink-faint)]">
          You haven&apos;t filed any RTI applications under this account yet. File one first, or enter a
          registration number manually below.
        </p>
      )}

  <form
  onSubmit={handleManualSubmit}
  className={`mt-5 space-y-5 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 sm:p-8 ${MODE_CLASSES.surfaceShadow}`}
>
        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> RTI Request Registration No.
          </label>
          <input
            value={manualRegNo}
            onChange={(e) => {
              setManualRegNo(e.target.value);
              setError(null);
            }}
            placeholder="e.g. RTI/2026/A1B2C3D4"
            className="mt-1.5 w-full max-w-sm rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)] sm:w-72"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-[color:var(--color-error)]/25 bg-[color:var(--color-error-soft)] px-3.5 py-2.5 text-sm text-[color:var(--color-error)]">
            {error}
          </p>
        )}

        <div className="flex justify-center pt-1">
          <button
            type="submit"
            disabled={verifying !== null}
            className="rounded-full bg-[color:var(--color-navy)] px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] disabled:opacity-60"
          >
            {verifying !== null ? "Verifying…" : "Submit"}
          </button>
        </div>
      </form>
    </>
  );
}
