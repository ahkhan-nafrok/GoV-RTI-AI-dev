"use client";
import { useEffect, useRef, useState } from "react";
import type { Dispatch } from "react";
import { guidedCopy } from "@/lib/content/guided-copy";
import type { JourneyState, JourneyAction } from "./types";
import type { GeneratedRequest, RequestValidation } from "@/lib/validation/schema";

const DEBOUNCE_MS = 600;

export function DraftAndCheckStep({
  state,
  dispatch,
}: {
  state: JourneyState;
  dispatch: Dispatch<JourneyAction>;
}) {
  const generated = useRef(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Generate the draft once, on entering this stage.
  useEffect(() => {
    if (generated.current) return;
    if (state.questions.length > 0) return;
    if (!state.journeyId || !state.matchId || !state.selectedAuthority || !state.suitability) return;
    generated.current = true;

    dispatch({ type: "LOADING_START" });
    fetch("/api/guided/generate-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        journeyId: state.journeyId,
        matchId: state.matchId,
        rawProblem: state.rawProblem,
        informationNeeds: state.suitability.informationNeeds,
        authorityId: state.selectedAuthority.authorityId,
      }),
    })
      .then((r) => r.json())
      .then((json: { requestId: string; request: GeneratedRequest } | { error: string }) => {
        if ("error" in json) {
          dispatch({ type: "STAGE_ERROR", message: json.error });
          return;
        }
        dispatch({ type: "DRAFT_GENERATED", questions: json.request.questions, requestId: json.requestId });
        runValidation(json.requestId, json.request.questions);
      })
      .catch(() => dispatch({ type: "STAGE_ERROR", message: guidedCopy.shared.genericError }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.journeyId, state.matchId, state.selectedAuthority, state.suitability]);

function runValidation(requestId: string, questions: typeof state.questions) {
  if (!state.selectedAuthority) return;
  fetch("/api/guided/validate-request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      requestId,
      authorityId: state.selectedAuthority.authorityId,
      questions,
    }),
  })
    .then((r) => r.json())
    .then((json: { validation: RequestValidation } | { error: string }) => {
      if ("error" in json) {
        dispatch({ type: "STAGE_ERROR", message: json.error });
        return;
      }
      dispatch({ type: "VALIDATION_UPDATED", validation: json.validation });
    })
    .catch(() => dispatch({ type: "STAGE_ERROR", message: guidedCopy.shared.genericError }));
}
  function editQuestion(id: string, text: string) {
    const updated = state.questions.map((q) => (q.id === id ? { ...q, text } : q));
    dispatch({ type: "QUESTIONS_EDITED", questions: updated });

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      if (state.requestId) runValidation(state.requestId, updated);
    }, DEBOUNCE_MS);
  }

  function useSuggestion(questionId: string, suggestion: string) {
    editQuestion(questionId, suggestion);
  }

  async function submit() {
    if (!state.journeyId || !state.selectedAuthority) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/guided/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          journeyId: state.journeyId,
          authorityId: state.selectedAuthority.authorityId,
          questions: state.questions,
        }),
      });
      const json = await res.json();
      if (!res.ok || "error" in json) {
        dispatch({ type: "STAGE_ERROR", message: json.error ?? guidedCopy.shared.genericError });
        return;
      }
      dispatch({ type: "SUBMITTED", submissionId: json.submissionId, registrationNumber: json.registrationNumber });
    } catch {
      dispatch({ type: "STAGE_ERROR", message: guidedCopy.shared.genericError });
    } finally {
      setSubmitting(false);
    }
  }

  if (state.loading && state.questions.length === 0) {
    return <p className="text-sm text-slate-600">{guidedCopy.intake.loadingLabel}</p>;
  }

  if (state.stageError && state.questions.length === 0) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
        <p>{state.stageError}</p>
        <button
          type="button"
          onClick={() => {
            generated.current = false;
            dispatch({ type: "CLEAR_ERROR" });
          }}
          className="mt-3 rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-900"
        >
          {guidedCopy.shared.retry}
        </button>
      </div>
    );
  }

  const issuesByQuestion = new Map((state.validation?.ai.issues ?? []).map((i) => [i.questionId, i]));
  const ready = state.validation?.readyToSubmit ?? false;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">{guidedCopy.draftAndCheck.heading}</h2>
        <p className="mt-2 text-sm text-slate-600">{guidedCopy.draftAndCheck.subheading}</p>
      </div>

      <div className="space-y-4">
        {state.questions.map((q) => {
          const issue = issuesByQuestion.get(q.id);
          return (
            <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <textarea
                value={q.text}
                onChange={(e) => editQuestion(q.id, e.target.value)}
                rows={2}
                className="w-full resize-none rounded-lg border border-slate-300 p-2 text-sm outline-none focus:ring-2 focus:ring-teal-600"
              />
              {issue && (
                <div className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  <p>{guidedCopy.draftAndCheck.notReadyBanner}</p>
                  {issue.suggestion && (
                    <button
                      type="button"
                      onClick={() => useSuggestion(q.id, issue.suggestion!)}
                      className="mt-2 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900"
                    >
                      {guidedCopy.draftAndCheck.useSuggestion}: “{issue.suggestion}”
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {state.validation && (
        <p className={`text-sm font-semibold ${ready ? "text-teal-700" : "text-amber-700"}`}>
          {ready ? guidedCopy.draftAndCheck.readyBanner : guidedCopy.draftAndCheck.notReadyBanner}
        </p>
      )}

      {state.stageError && <p className="text-sm text-rose-700">{state.stageError}</p>}

      <button
        type="button"
        onClick={submit}
        disabled={!ready || submitting}
        className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-60"
      >
        {submitting ? guidedCopy.intake.loadingLabel : guidedCopy.draftAndCheck.ctaPrimary}
      </button>
    </section>
  );
}