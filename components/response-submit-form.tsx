"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AIInterpretationCard, AIRecommendationCard, ErrorState, MODE_CLASSES } from "@/components/ui";
import { bandwidthEngine } from "@/lib/bandwidth/engine";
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
 * CSS-VAR MIGRATION (CODEBASE_AUDIT_AND_MIGRATION_PLAN.md §4/§8, step 5):
 * this file previously used raw Tailwind slate/teal classes
 * (border-slate-300, text-slate-900/600/500, bg-teal-700,
 * focus:ring-teal-600) instead of the shared --color-* tokens, making
 * it invisible to the Light/Rich mode system. Every color utility
 * below is now a shared token; the outer card also gains
 * MODE_CLASSES.surfaceShadow, matching every other card in the app.
 *
 * INSTRUMENTED (this pass): the analyze-response call is a real AI
 * round-trip a citizen waits on — the same tier as the other
 * instrumented calls elsewhere in the app (Express's flow, the two
 * filing actions). Swapped the raw fetch() for
 * bandwidthEngine.measureFetch() with no other change to the request/
 * response handling below.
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
      const { response } = await bandwidthEngine.measureFetch("/api/guided/analyze-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId, questions, responseText: text }),
      });
      const json = await response.json();
      if (!response.ok) {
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
          <p className="font-semibold text-[color:var(--color-ink)]">Question by question</p>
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
          <p className="font-semibold text-[color:var(--color-ink)]">What to do next</p>
          <p className="mt-1">{result.nextAction.explanation}</p>
        </AIRecommendationCard>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 ${MODE_CLASSES.surfaceShadow}`}
    >
      <p className="font-semibold text-[color:var(--color-ink)]">Paste the official response you received</p>
      <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">
        We&apos;ll compare it against your original questions, question by question, and suggest a next step.
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_CHARS}
        rows={8}
        placeholder="Paste the text of the response you received from the public authority…"
        className="mt-4 w-full rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-3 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
      />
      <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">{MAX_CHARS - text.length} characters remaining</p>
      {error && (
        <div className="mt-3">
          <ErrorState>{error}</ErrorState>
        </div>
      )}
      <button
        type="button"
        onClick={submit}
        disabled={submitting}
        className="mt-4 rounded-lg bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] disabled:opacity-60"
      >
        {submitting ? "Analyzing…" : "Analyze this response"}
      </button>
    </div>
  );
}