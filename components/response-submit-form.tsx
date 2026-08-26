"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AIInterpretationCard, AIRecommendationCard, ErrorState } from "@/components/ui";
import type { RequestQuestion } from "@/lib/validation/schema";

type AnalysisResult = {
  analysis: {
    perQuestion: { questionId: string; outcome: string; explanation: string }[];
    overallAssessment: string;
  };
  nextAction: { explanation: string };
};

const MAX_CHARS = 10_000;

/**
 * NEW COMPONENT (AUDIT.md §4) — closes the confirmed P0 gap: there was
 * no citizen-facing way to submit a real official response for
 * analysis anywhere in the app. lib/services/responseService.ts's
 * processOfficialResponse() (called via POST /api/guided/analyze-
 * response) already did everything needed end to end — question-by-
 * question comparison, next-action guidance, PII redaction, and
 * persistence to officialResponses. The only thing missing was a door
 * for a citizen to actually type or paste their response into. This
 * is that door.
 *
 * Renders inside components/case-detail.tsx, in place of the old "No
 * response has been recorded" message, whenever
 * focus === "response" && !record.officialResponse.
 *
 * On success, the result is rendered immediately from the POST
 * response (no extra round trip needed to show it to the citizen),
 * and router.refresh() re-fetches the parent Server Component in the
 * background so a later visit to this page reads the persisted,
 * cached version — same as every other case already does via
 * getCaseDetailBySubmissionId()'s cachedAnalysis/cachedNextAction.
 *
 * PII handling: no separate check needed here — processOfficialResponse()
 * already calls assertNoPii() on the raw response text server-side
 * before doing anything else with it (see responseService.ts). A
 * PiiRejectedError comes back from the route as a normal
 * { error: string } 400, which this component just displays like any
 * other error.
 */
export function ResponseSubmitForm({
  submissionId,
  questions,
}: {
  submissionId: string;
  questions: RequestQuestion[];
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  async function submit() {
    if (!text.trim()) {
      setError("Paste or type the official response text before continuing.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/guided/analyze-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId, questions, responseText: text }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "We couldn't analyze that response. Please try again.");
        return;
      }
      setResult(json as AnalysisResult);
      router.refresh();
    } catch {
      setError("We couldn't analyze that response. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="space-y-3">
        <AIInterpretationCard>
          <p className="font-semibold text-slate-900">Question by question</p>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            {result.analysis.perQuestion.map((item) => (
              <li key={item.questionId}>
                <strong>{item.outcome.replaceAll("_", " ")}:</strong> {item.explanation}
              </li>
            ))}
          </ul>
          <p className="mt-3">{result.analysis.overallAssessment}</p>
        </AIInterpretationCard>
        <AIRecommendationCard>
          <p className="font-semibold text-slate-900">What to do next</p>
          <p className="mt-1">{result.nextAction.explanation}</p>
        </AIRecommendationCard>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="font-semibold text-slate-900">Paste the official response you received</p>
      <p className="mt-1 text-sm text-slate-600">
        We&apos;ll compare it against your original questions, question by question, and suggest a next step.
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_CHARS}
        rows={8}
        placeholder="Paste the text of the response you received from the public authority…"
        className="mt-4 w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:ring-2 focus:ring-teal-600"
      />
      <p className="mt-1 text-xs text-slate-500">{MAX_CHARS - text.length} characters remaining</p>
      {error && (
        <div className="mt-3">
          <ErrorState>{error}</ErrorState>
        </div>
      )}
      <button
        type="button"
        onClick={submit}
        disabled={submitting}
        className="mt-4 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-60"
      >
        {submitting ? "Analyzing…" : "Analyze this response"}
      </button>
    </div>
  );
}