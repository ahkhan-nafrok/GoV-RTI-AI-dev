"use client";

import { useState } from "react";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import {
  AIInterpretationCard,
  AIRecommendationCard,
  OfficialSourceCard,
  EmptyState,
  ErrorState,
  StatusBadge,
} from "@/components/ui";
import { IconLandmark, IconSparkle } from "@/components/home/icons";
import { STATUS_LABELS } from "@/lib/content/status-labels";

/**
 * REAL VERSION — replaces the static mockup (AUDIT.md P3). That
 * version had its own hardcoded DEMO_CASES array shaped like
 * DOPTR/E/2026/101XX and could never match a real registration number
 * — RTI/, EXP/, or SIM- prefixed ones from an actual filing always
 * returned "not found." This now calls the real, already-working
 * /api/case-status route (case-status/route.ts), same one
 * case-detail.tsx and the confirmation pages' "Track Status" links
 * always assumed existed on the other end.
 *
 * NO SESSION CHECK — deliberate, not an oversight. /api/case-status
 * is a public lookup-by-registration-number tool, same as the real
 * RTI Online portal's View Status: anyone who has the number can
 * check it, no login required. This is a different, correct design
 * from /view-history (a personal list, which does require login) —
 * see app/view-history/page.tsx's header for that reasoning.
 *
 * The 10 seeded demo cases (scripts/seed-demo-cases.ts) are real rows
 * in `submissions` with fixed registration numbers, so the quick-pick
 * buttons below are just real lookups against real data — no separate
 * demo dataset needed. Removing the old local STATUS_LABELS map also
 * closes the P9 duplication finding for this file specifically.
 */

type QuestionAssessment = { questionId: string; outcome: string; explanation: string };

type CaseStatusResponse = {
  case: {
    submissionId: string;
    registrationNumber: string;
    authorityName: string;
    submittedAt: string;
  };
  deadline: { daysElapsed: number; daysRemaining: number; isOverdue: boolean };
  officialStatus: string;
  officialStatusRaw: string;
  deemedRefusal?: boolean;
  aiExplanation: { explanation: string; whatToDoNow: string } | null;
  response: {
    rawText: string;
    receivedAt: string;
    analysis: { perQuestion: QuestionAssessment[]; overallAssessment: string } | null;
    nextAction: { explanation: string } | null;
  } | null;
};

const DEMO_QUICK_PICKS = [
  { regNo: "DOPTR/E/2026/10101", label: "Passport status — just filed" },
  { regNo: "DOPTR/E/2026/10102", label: "PF withdrawal — still in process" },
  { regNo: "DOPTR/E/2026/10103", label: "Railway records — transferred" },
  { regNo: "DOPTR/E/2026/10104", label: "Scholarship delay — fully answered" },
  { regNo: "DOPTR/E/2026/10105", label: "Income tax refund — partially answered" },
  { regNo: "DOPTR/E/2026/10106", label: "Aadhaar update — information denied" },
  { regNo: "DOPTR/E/2026/10107", label: "General grievance — wrong authority" },
  { regNo: "DOPTR/E/2026/10108", label: "Train refund — no reply (overdue)" },
  { regNo: "DOPTR/E/2026/10109", label: "PF withdrawal (BPL) — quickly answered" },
  { regNo: "DOPTR/E/2026/10110", label: "Scholarship — denied (commercial confidence)" },
] as const;

function DeadlineBar({ deadline }: { deadline: CaseStatusResponse["deadline"] }) {
  const pct = Math.min(100, Math.round((deadline.daysElapsed / 30) * 100));
  return (
    <div className="mt-3">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-border-warm)]">
        <div
          className={`h-full rounded-full ${deadline.isOverdue ? "bg-[color:var(--color-error)]" : "bg-[color:var(--color-navy)]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1.5 text-xs font-medium text-[color:var(--color-ink-faint)]">
        {deadline.isOverdue
          ? `${Math.abs(deadline.daysRemaining)} days past the 30-day reply deadline`
          : `${deadline.daysElapsed} of 30 days elapsed — ${deadline.daysRemaining} days remaining`}
      </p>
    </div>
  );
}

export default function ViewStatusPage() {
  const [regNo, setRegNo] = useState("");
  const [result, setResult] = useState<CaseStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function lookup(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;

    setSearched(true);
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`/api/case-status?regNo=${encodeURIComponent(trimmed)}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "We couldn't look that up. Please try again.");
        return;
      }
      setResult(json as CaseStatusResponse);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void lookup(regNo);
  }

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "View status" }]} />
      <PageHeader title="Check an RTI application status">
        <p>
          Enter a registration number to look up its real status, or pick a demo case below. Official status and
          AI interpretation are always shown separately.
        </p>
      </PageHeader>

      <form
        onSubmit={handleSubmit}
        className="mt-8 max-w-2xl rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 shadow-sm"
      >
        <label htmlFor="regNo" className="text-sm font-semibold text-[color:var(--color-ink)]">
          Registration number
        </label>
        <input
          id="regNo"
          value={regNo}
          onChange={(e) => setRegNo(e.target.value)}
          placeholder="e.g. RTI/2026/A1B2C3D4"
          className="mt-2 w-full rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-3 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
        />
        <button
          type="submit"
          disabled={loading}
          className="mt-4 rounded-full bg-[color:var(--color-navy)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] disabled:opacity-60"
        >
          {loading ? "Checking…" : "Check status"}
        </button>
      </form>

      <div className="mt-8 max-w-2xl">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-[color:var(--color-navy)]">
          <IconSparkle className="size-4 text-[color:var(--color-saffron)]" />
          Or try a demo case
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {DEMO_QUICK_PICKS.map((c) => (
            <button
              key={c.regNo}
              type="button"
              onClick={() => {
                setRegNo(c.regNo);
                void lookup(c.regNo);
              }}
              disabled={loading}
              className="rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-3.5 text-left text-sm transition-colors hover:border-[color:var(--color-navy)] hover:bg-[color:var(--color-navy-soft)] disabled:opacity-60"
            >
              <p className="font-mono-num text-xs text-[color:var(--color-ink-faint)]">{c.regNo}</p>
              <p className="mt-1 text-[color:var(--color-ink)]">{c.label}</p>
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="mt-6 max-w-3xl rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-5 py-4 text-sm text-[color:var(--color-ink-soft)]">
          Checking…
        </div>
      )}

      {!loading && error && (
        <div className="mt-6 max-w-3xl">
          <ErrorState>{error}</ErrorState>
        </div>
      )}

      {!loading && !result && !error && !searched && (
        <div className="mt-6 max-w-3xl">
          <EmptyState title="No status displayed yet">Enter or pick a registration number to view its status.</EmptyState>
        </div>
      )}

      {!loading && result && (
        <div className="mt-8 grid max-w-3xl gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
                <IconLandmark className="size-5" />
              </span>
              <div>
                <p className="font-mono-num text-xs text-[color:var(--color-ink-faint)]">
                  {result.case.registrationNumber}
                </p>
                <p className="mt-0.5 font-semibold text-[color:var(--color-ink)]">{result.case.authorityName}</p>
              </div>
            </div>
            <StatusBadge status={STATUS_LABELS[result.officialStatus] ?? result.officialStatus} />
          </div>

          <OfficialSourceCard>
            <p className="font-semibold text-[color:var(--color-ink)]">{result.officialStatusRaw}</p>
            {!result.response && <DeadlineBar deadline={result.deadline} />}
          </OfficialSourceCard>

          {result.deemedRefusal && (
            <AIRecommendationCard>
              <p className="font-semibold text-[color:var(--color-ink)]">No reply within the statutory deadline</p>
              <p className="mt-1">
                Under Section 7(2) of the RTI Act, this counts as a deemed refusal. You&apos;re entitled to file a
                First Appeal now, free of charge, citing the lack of response.
              </p>
            </AIRecommendationCard>
          )}

          {result.aiExplanation && (
            <AIInterpretationCard>
              <p>{result.aiExplanation.explanation}</p>
              <p className="mt-2">{result.aiExplanation.whatToDoNow}</p>
            </AIInterpretationCard>
          )}

          {result.response && (
            <>
              <OfficialSourceCard>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-ink-faint)]">
                  Official response
                </p>
                <p className="mt-2">{result.response.rawText}</p>
              </OfficialSourceCard>

              {result.response.analysis && (
                <AIInterpretationCard>
                  <p className="font-semibold text-[color:var(--color-ink)]">Question by question</p>
                  <ul className="mt-2 list-disc space-y-2 pl-5">
                    {result.response.analysis.perQuestion.map((item) => (
                      <li key={item.questionId}>
                        <strong>{item.outcome.replaceAll("_", " ")}:</strong> {item.explanation}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3">{result.response.analysis.overallAssessment}</p>
                </AIInterpretationCard>
              )}

              {!result.response.analysis && (
                <AIInterpretationCard>
                  <p>
                    We couldn&apos;t generate a question-by-question breakdown of this response right now. The
                    official reply above is still accurate — try again shortly for the detailed analysis.
                  </p>
                </AIInterpretationCard>
              )}

              {result.response.nextAction && (
                <AIRecommendationCard>
                  <p className="font-semibold text-[color:var(--color-ink)]">What to do next</p>
                  <p className="mt-1">{result.response.nextAction.explanation}</p>
                </AIRecommendationCard>
              )}
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}