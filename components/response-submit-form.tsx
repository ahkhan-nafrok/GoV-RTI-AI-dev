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
        className="gradient-cta-btn interactive-lift mt-4 rounded-full px-5 py-3 font-semibold text-white transition-colors disabled:opacity-60"
      >
        {submitting ? "Analyzing…" : "Analyze this response"}
      </button>
    </div>
  );
}