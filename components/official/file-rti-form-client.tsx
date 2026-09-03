"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconDraft } from "@/components/home/icons";

const MAX_CHARS = 3000;

type QualityIssue = { questionId: string; issue: string; suggestion: string | null };

/**
 * The citizen's own text field — deliberately never pre-filled by AI.
 * Two optional, non-blocking assists:
 *   - "See reference questions" -> /api/guided/generate-request
 *     (advisory list, shown alongside, never inserted into the textarea)
 *   - "Check my wording" -> /api/guided/validate-request
 *     (flags issues, never rewrites, never blocks the Continue button)
 *
 * On submit, bridges to /file-rti/payment via sessionStorage — same
 * pattern the existing submit-first-appeal flow already uses, so this
 * stays consistent with the rest of the app rather than inventing a
 * second state-passing mechanism.
 */
export function FileRtiFormClient({ journeyId, citizenName }: { journeyId: string; citizenName: string }) {
  const router = useRouter();
  const [applicationText, setApplicationText] = useState("");
  const [isBpl, setIsBpl] = useState<"yes" | "no">("no");
  const [fileName, setFileName] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);

  const [referenceQuestions, setReferenceQuestions] = useState<string[] | null>(null);
  const [loadingReference, setLoadingReference] = useState(false);

  const [qualityIssues, setQualityIssues] = useState<QualityIssue[] | null>(null);
  const [loadingCheck, setLoadingCheck] = useState(false);

  const charsLeft = MAX_CHARS - applicationText.length;
  const canSubmit = applicationText.trim().length > 0;

  async function loadReference() {
    setLoadingReference(true);
    try {
      const res = await fetch("/api/guided/generate-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journeyId }),
      });
      const json = await res.json();
      if (res.ok) setReferenceQuestions(json.referenceQuestions ?? []);
    } finally {
      setLoadingReference(false);
    }
  }

  async function runQualityCheck() {
    if (!applicationText.trim()) return;
    setLoadingCheck(true);
    try {
      const res = await fetch("/api/guided/validate-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationText }),
      });
      const json = await res.json();
      if (res.ok) setQualityIssues(json.check?.issues ?? []);
    } finally {
      setLoadingCheck(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAttempted(true);
    if (!canSubmit) return;

    sessionStorage.setItem(
      "rti-file-rti-form",
      JSON.stringify({ journeyId, applicationText, isBpl, fileName }),
    );
    router.push(
      isBpl === "yes"
        ? `/file-rti/confirmation?journeyId=${encodeURIComponent(journeyId)}`
        : `/file-rti/payment?journeyId=${encodeURIComponent(journeyId)}`,
    );
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconDraft className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
            Signed in as {citizenName}
          </p>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">
            Write your RTI application
          </h2>
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-[color:var(--color-ink-soft)]">
        Write your own request, in your own words. We don&apos;t draft this for you — the tools below are optional
        and only ever offer suggestions, never fill this in automatically.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-6 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 shadow-sm sm:p-8"
      >
        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> Text of your RTI application
          </label>
          <textarea
            value={applicationText}
            maxLength={MAX_CHARS}
            onChange={(e) => setApplicationText(e.target.value)}
            rows={8}
            placeholder="State clearly what recorded information you are requesting — status, dates, copies of orders or correspondence…"
            className="mt-1.5 w-full resize-y rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm leading-6 text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
          />
          <p className="mt-1.5 text-xs text-[color:var(--color-ink-faint)]">
            {charsLeft} of {MAX_CHARS} characters remaining.
          </p>
          {attempted && !applicationText.trim() && (
            <p className="mt-1 text-xs font-medium text-[color:var(--color-error)]">Required.</p>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={loadReference}
            disabled={loadingReference}
            className="rounded-full border border-[color:var(--color-border-warm)] px-4 py-2 text-xs font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)] disabled:opacity-60"
          >
            {loadingReference ? "Loading…" : "See reference questions"}
          </button>
          <button
            type="button"
            onClick={runQualityCheck}
            disabled={loadingCheck || !applicationText.trim()}
            className="rounded-full border border-[color:var(--color-border-warm)] px-4 py-2 text-xs font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)] disabled:opacity-60"
          >
            {loadingCheck ? "Checking…" : "Check my wording"}
          </button>
        </div>

        {referenceQuestions && referenceQuestions.length > 0 && (
          <div className="rounded-lg bg-[color:var(--color-accent-blue-soft)] p-4 text-sm text-[color:var(--color-ink)]">
            <p className="font-semibold">You might consider asking</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {referenceQuestions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>
        )}

        {qualityIssues && qualityIssues.length > 0 && (
          <div className="rounded-lg bg-[color:var(--color-alert-soft)] p-4 text-sm text-[color:var(--color-alert)]">
            <p className="font-semibold">A few things worth reviewing</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {qualityIssues.map((issue) => (
                <li key={issue.questionId + issue.issue}>{issue.suggestion ?? issue.issue.replaceAll("_", " ")}</li>
              ))}
            </ul>
          </div>
        )}
        {qualityIssues && qualityIssues.length === 0 && (
          <p className="text-sm font-semibold text-[color:var(--color-ashoka)]">No issues found — looks ready.</p>
        )}

        <div>
          <p className="text-sm font-medium text-[color:var(--color-ink)]">Are you Below Poverty Line?</p>
          <div className="mt-2 flex gap-5 text-sm text-[color:var(--color-ink-soft)]">
            <label className="inline-flex items-center gap-2">
              <input type="radio" name="bpl" checked={isBpl === "yes"} onChange={() => setIsBpl("yes")} className="accent-[color:var(--color-navy)]" />
              Yes
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="radio" name="bpl" checked={isBpl === "no"} onChange={() => setIsBpl("no")} className="accent-[color:var(--color-navy)]" />
              No
            </label>
          </div>
          {isBpl === "yes" && (
            <p className="mt-2 rounded-lg border border-[color:var(--color-alert)]/20 bg-[color:var(--color-alert-soft)] px-3 py-2 text-xs leading-5 text-[color:var(--color-alert)]">
              BPL applicants are exempt from the ₹10 RTI fee. Upload BPL certificate below.
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">Supporting Document</label>
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
            className="mt-1.5 block text-sm text-[color:var(--color-ink-soft)] file:mr-3 file:rounded-full file:border-0 file:bg-[color:var(--color-navy-soft)] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[color:var(--color-navy)] hover:file:bg-[color:var(--color-navy)] hover:file:text-white"
          />
          <p className="mt-1.5 text-xs text-[color:var(--color-ink-faint)]">PDF format only, up to 1MB. (Demo — not actually uploaded.)</p>
        </div>

        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-full border border-[color:var(--color-border-warm)] px-6 py-3 text-sm font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
          >
            Back
          </button>
          <button
            type="submit"
            className="rounded-full bg-[color:var(--color-navy)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)]"
          >
            {isBpl === "yes" ? "Submit Application" : "Proceed to Payment"}
          </button>
        </div>
      </form>
    </>
  );
}