"use client";

import { useEffect, useRef, useState, type Dispatch } from "react";
import { AIInterpretationCard, ErrorState } from "@/components/ui";
import { AIWorkingCard } from "./shared/AILoadingState";
import { StageError } from "./shared/StageError";
import { AuthorityBrowser } from "./shared/AuthorityBrowser";
import { getAuthorityById } from "@/lib/authorities/search";
import type { JourneyState, JourneyAction } from "./types";
import type { AuthorityCandidate, Authority } from "@/lib/validation/schema";
import type { SVGProps, JSX } from "react";
type AuthorityResponse =
  | { matchId: string; candidates: AuthorityCandidate[]; noConfidentMatch: boolean }
  | { error: string };

const CONFIDENCE_LABEL: Record<AuthorityCandidate["confidence"], string> = {
  high: "Strong match",
  medium: "Possible match",
  low: "Uncertain match",
};

const CONFIDENCE_TONE: Record<AuthorityCandidate["confidence"], string> = {
  high: "bg-[color:var(--color-ashoka-soft)] text-[color:var(--color-ashoka)]",
  medium: "bg-[color:var(--color-saffron-soft)] text-[color:var(--color-saffron)]",
  low: "bg-[color:var(--color-navy-soft)] text-[color:var(--color-ink-faint)]",
};

/**
 * Round 2 change: the manual AuthorityBrowser now renders unconditionally
 * below the AI result, at every confidence level — not only inside the
 * noConfidentMatch branch. Every path that confirms a selection now also
 * POSTs to /api/guided/select-authority to persist it immediately (see
 * requestService.ts's confirmAuthoritySelection) — this used to happen
 * as a side effect of request generation, which no longer exists here.
 */
export function AuthorityStep({ state, dispatch }: { state: JourneyState; dispatch: Dispatch<JourneyAction> }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const fetchedRef = useRef(false);

  async function fetchCandidates() {
    if (!state.journeyId || !state.suitability) return;
    dispatch({ type: "LOADING_START" });
    try {
      const response = await fetch("/api/guided/authority", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journeyId: state.journeyId, informationNeeds: state.suitability.informationNeeds }),
      });
      const json = (await response.json()) as AuthorityResponse;
      if (!response.ok || "error" in json) {
        dispatch({ type: "STAGE_ERROR", message: "error" in json ? json.error : "Something went wrong." });
        return;
      }
      dispatch({ type: "AUTHORITY_RESOLVED", matchId: json.matchId, candidates: json.candidates, noConfidentMatch: json.noConfidentMatch });
    } catch {
      dispatch({ type: "STAGE_ERROR", message: "Something went wrong." });
    }
  }

  useEffect(() => {
    if (fetchedRef.current) return;
    if (state.candidates.length > 0 || state.noConfidentMatch) return;
    fetchedRef.current = true;
    void fetchCandidates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function persistAndConfirm(candidate: AuthorityCandidate) {
    if (state.matchId) {
      try {
        await fetch("/api/guided/select-authority", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ matchId: state.matchId, authorityId: candidate.authorityId }),
        });
      } catch {
        // Non-blocking — the citizen still proceeds; this is an audit
        // write, not a gate. Worth a retry/log in a production build.
      }
    }
    dispatch({ type: "AUTHORITY_SELECTED", candidate });
  }

  function confirmManualSelection(authority: Authority) {
    void persistAndConfirm({
      authorityId: authority.id,
      confidence: "low",
      reason: "You chose this office yourself from the directory.",
      source: "ai_recommendation",
    });
  }

  if (state.loading) {
    return (
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">Who holds this information</h2>
        <AIWorkingCard phrases={["Reviewing what you've shared…", "Finding the right office…"]} />
      </section>
    );
  }

  if (state.stageError) {
    return (
      <section>
        <h2 className="mb-3 text-lg font-semibold text-[color:var(--color-ink)]">Who holds this information</h2>
        <StageError message={state.stageError} onRetry={fetchCandidates} />
      </section>
    );
  }

  const showNoMatch = state.noConfidentMatch || (state.candidates.length === 0 && fetchedRef.current);

  return (
    <section className="space-y-5">
      {showNoMatch && (
        <>
          <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">We couldn&apos;t confidently identify the right office</h2>
          <ErrorState>Rather than guess, we&apos;re stopping here — pick the right office yourself below.</ErrorState>
        </>
      )}

      {!showNoMatch && state.candidates.length === 1 && (
        <>
          <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">Who holds this information</h2>
          {(() => {
            const candidate = state.candidates[0];
            const authority = getAuthorityById(candidate.authorityId);
            return (
              <>
                <AIInterpretationCard>
                  <p className="font-semibold text-[color:var(--color-ink)]">{authority?.name ?? candidate.authorityId}</p>
                  <p className="mt-2">Based on what you're asking about, this is the office most likely to hold it.</p>
                  <p className="mt-2">
                    <span className="font-semibold">Why this office: </span>
                    {candidate.reason}
                  </p>
                </AIInterpretationCard>
                <button
                  type="button"
                  onClick={() => persistAndConfirm(candidate)}
                  className="mt-4 rounded-full bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white hover:bg-[color:var(--color-navy-hover)]"
                >
                  Use this office
                </button>
              </>
            );
          })()}
        </>
      )}

      {!showNoMatch && state.candidates.length > 1 && (
        <>
          <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">Choose the office that best matches your situation</h2>
          <div className="grid gap-3">
            {state.candidates.map((candidate) => {
              const authority = getAuthorityById(candidate.authorityId);
              const isSelected = selectedId === candidate.authorityId;
              return (
                <button
                  key={candidate.authorityId}
                  type="button"
                  onClick={() => setSelectedId(candidate.authorityId)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? "border-[color:var(--color-navy)] bg-[color:var(--color-navy-soft)] ring-2 ring-[color:var(--color-navy)]"
                      : "border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] hover:border-[color:var(--color-navy)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-[color:var(--color-ink)]">{authority?.name ?? candidate.authorityId}</p>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${CONFIDENCE_TONE[candidate.confidence]}`}>
                      {CONFIDENCE_LABEL[candidate.confidence]}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">{candidate.reason}</p>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={!selectedId}
            onClick={() => {
              const candidate = state.candidates.find((c) => c.authorityId === selectedId);
              if (candidate) void persistAndConfirm(candidate);
            }}
            className="mt-4 rounded-full bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white hover:bg-[color:var(--color-navy-hover)] disabled:opacity-50"
          >
            Use this office
          </button>
        </>
      )}

      {/* Always visible now — not gated behind noConfidentMatch. */}
      <AuthorityBrowser onSelect={confirmManualSelection} />
    </section>
  );
}