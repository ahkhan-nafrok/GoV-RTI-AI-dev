"use client";

import { useState } from "react";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import { AIInterpretationCard, AIRecommendationCard, OfficialSourceCard, EmptyState, ErrorState, StatusBadge } from "@/components/ui";
import { STATUS_LABELS } from "@/lib/content/status-labels";

/**
 * Rewritten from a single hardcoded example behind a fake button to a
 * real lookup against seeded demo cases (see scripts/seed-demo-cases.ts)
 * via /api/case-status. AI is used only where it adds real
 * interpretive value (see that route's header comment) — the deadline
 * math below (days remaining / overdue) is computed server-side from
 * real dates, never from a model.
 *
 * The demo picker list exists because a real citizen (or a judge)
 * can't be expected to memorize a registration number — the input
 * field still mirrors the real portal's UX, but a visible list of
 * known demo cases makes this actually usable without that memory.
 *
 * Status labels live in lib/content/status-labels.ts, shared with
 * View History, so the two pages can't drift on wording.
 */

const DEMO_CASES = [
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

type QuestionAssessment = { questionId: string; outcome: string; explanation: string };
type CaseResult = {
  case: {
    submissionId: string;
    registrationNumber: string;
    authorityName: string;
    questions: { id: string; text: string }[];
    submittedAt: string;
  };
  deadline: { daysElapsed: number; daysRemaining: number; isOverdue: boolean };
  officialStatus: string;
  officialStatusRaw: string;
  aiExplanation: { explanation: string; whatToDoNow: string } | null;
  response: {
    rawText: string;
    receivedAt: string;
    analysis: { perQuestion: QuestionAssessment[]; overallAssessment: string };
    nextAction: { action: string; explanation: string };
  } | null;
  deemedRefusal?: boolean;
};

export default function ViewStatusPage() {
  const [regNo, setRegNo] = useState("");
  const [result, setResult] = useState<CaseResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function lookup(value: string) {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/case-status?regNo=${encodeURIComponent(value)}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Something went wrong. Please try again.");
        return;
      }
      setResult(json as CaseResult);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (regNo.trim()) lookup(regNo.trim());
  }

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "View status" }]} />
      <PageHeader title="Check an RTI application status">
        <p>Enter a registration number, or pick a demo case below. Official status and AI interpretation are always shown separately.</p>
      </PageHeader>

      <form onSubmit={handleSubmit} className="mt-8 max-w-2xl rounded-xl border bg-white p-5">
        <label htmlFor="regNo" className="font-semibold">Registration number</label>
        <input
          id="regNo"
          value={regNo}
          onChange={(e) => setRegNo(e.target.value)}
          placeholder="e.g. DOPTR/E/2026/10104"
          className="mt-3 w-full rounded-lg border p-3"
        />
        <button type="submit" disabled={loading} className="mt-4 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-60">
          {loading ? "Checking…" : "Check status"}
        </button>
      </form>

      <div className="mt-6 max-w-2xl">
        <p className="text-sm font-semibold text-slate-700">Or try a demo case:</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {DEMO_CASES.map((c) => (
            <button
              key={c.regNo}
              type="button"
              onClick={() => { setRegNo(c.regNo); lookup(c.regNo); }}
              className="rounded-lg border border-slate-200 bg-white p-3 text-left text-sm hover:border-teal-300 hover:bg-teal-50"
            >
              <p className="font-mono text-xs text-slate-500">{c.regNo}</p>
              <p className="mt-1 text-slate-800">{c.label}</p>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-6 max-w-3xl">
          <ErrorState>{error}</ErrorState>
        </div>
      )}

      {!result && !error && !loading && (
        <div className="mt-6 max-w-3xl">
          <EmptyState title="No status displayed yet">Enter or pick a registration number to view its status.</EmptyState>
        </div>
      )}

      {result && (
        <div className="mt-6 grid max-w-3xl gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">{result.case.registrationNumber}</p>
              <p className="mt-1 font-semibold text-slate-900">{result.case.authorityName}</p>
            </div>
            <StatusBadge status={STATUS_LABELS[result.officialStatus] ?? result.officialStatus} />
          </div>

          <OfficialSourceCard>
            <p className="font-semibold">{result.officialStatusRaw}</p>
            {!result.response && (
              <p className="mt-2 text-sm">
                {result.deadline.isOverdue
                  ? `${Math.abs(result.deadline.daysRemaining)} days past the 30-day reply deadline.`
                  : `${result.deadline.daysElapsed} of 30 days elapsed — ${result.deadline.daysRemaining} days remaining before the reply deadline.`}
              </p>
            )}
          </OfficialSourceCard>

          {result.deemedRefusal && (
            <AIRecommendationCard>
              <p className="font-semibold text-slate-900">No reply within the statutory deadline</p>
              <p className="mt-1">
                Under Section 7(2) of the RTI Act, this counts as a deemed refusal. You're entitled to file a First
                Appeal now, free of charge, citing the lack of response.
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
                <p className="text-xs font-semibold text-slate-500">Official response</p>
                <p className="mt-2">{result.response.rawText}</p>
              </OfficialSourceCard>

              <AIInterpretationCard>
                <p className="font-semibold text-slate-900">Question by question</p>
                <ul className="mt-2 list-disc space-y-2 pl-5">
                  {result.response.analysis.perQuestion.map((item) => (
                    <li key={item.questionId}>
                      <strong>{item.outcome.replaceAll("_", " ")}:</strong> {item.explanation}
                    </li>
                  ))}
                </ul>
                <p className="mt-3">{result.response.analysis.overallAssessment}</p>
              </AIInterpretationCard>

              <AIRecommendationCard>
                <p className="font-semibold text-slate-900">What to do next</p>
                <p className="mt-1">{result.response.nextAction.explanation}</p>
              </AIRecommendationCard>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}