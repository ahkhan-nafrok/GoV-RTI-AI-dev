"use client";

import { useEffect, useRef, useState, type Dispatch } from "react";
import Link from "next/link";
import { AIInterpretationCard, ErrorState } from "@/components/ui";
import { AIWorkingCard } from "./shared/AILoadingState";
import { StageError } from "./shared/StageError";
import { AuthorityBrowser } from "./shared/AuthorityBrowser";
import { guidedCopy } from "@/lib/content/guided-copy";
import { getAuthorityById } from "@/lib/authorities/search";
import type { JourneyState, JourneyAction } from "./types";
import type { AuthorityCandidate, Authority } from "@/lib/validation/schema";

type AuthorityResponse =
  | { matchId: string; candidates: AuthorityCandidate[]; noConfidentMatch: boolean }
  | { error: string };

const CONFIDENCE_LABEL: Record<AuthorityCandidate["confidence"], string> = {
  high: guidedCopy.authority.confidenceHigh,
  medium: guidedCopy.authority.confidenceMedium,
  low: guidedCopy.authority.confidenceLow,
};

const CONFIDENCE_TONE: Record<AuthorityCandidate["confidence"], string> = {
  high: "bg-[color:var(--color-ashoka-soft)] text-[color:var(--color-ashoka)]",
  medium: "bg-[color:var(--color-saffron-soft)] text-[color:var(--color-saffron)]",
  low: "bg-[color:var(--color-navy-soft)] text-[color:var(--color-ink-faint)]",
};

export function AuthorityStep({
  state,
  dispatch,
}: {
  state: JourneyState;
  dispatch: Dispatch<JourneyAction>;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const fetchedRef = useRef(false);

  async function fetchCandidates() {
    if (!state.journeyId || !state.suitability) return;
    dispatch({ type: "LOADING_START" });
    try {
      const response = await fetch("/api/guided/authority", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          journeyId: state.journeyId,
          informationNeeds: state.suitability.informationNeeds,
        }),
      });
      const json = (await response.json()) as AuthorityResponse;

      if (!response.ok || "error" in json) {
        dispatch({
          type: "STAGE_ERROR",
          message: "error" in json ? json.error : guidedCopy.shared.genericError,
        });
        return;
      }

      dispatch({
        type: "AUTHORITY_RESOLVED",
        matchId: json.matchId,
        candidates: json.candidates,
        noConfidentMatch: json.noConfidentMatch,
      });
    } catch {
      dispatch({ type: "STAGE_ERROR", message: guidedCopy.shared.genericError });
    }
  }

  useEffect(() => {
    if (fetchedRef.current) return;
    if (state.candidates.length > 0 || state.noConfidentMatch) return;
    fetchedRef.current = true;
    void fetchCandidates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function confirmSelection(candidate: AuthorityCandidate) {
    dispatch({ type: "AUTHORITY_SELECTED", candidate });
  }

  function confirmManualSelection(authority: Authority) {
    confirmSelection({
      authorityId: authority.id,
      confidence: "low",
      reason: guidedCopy.authority.manualPickReason,
    });
  }

  if (state.loading) {
    return (
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">{guidedCopy.authority.heading}</h2>
        <AIWorkingCard phrases={["Reviewing what you've shared…", "Finding the right office…"]} />
      </section>
    );
  }

  if (state.stageError) {
    return (
      <section>
        <h2 className="mb-3 text-lg font-semibold text-[color:var(--color-ink)]">{guidedCopy.authority.heading}</h2>
        <StageError message={state.stageError} onRetry={fetchCandidates} />
      </section>
    );
  }

  if (state.noConfidentMatch || (state.candidates.length === 0 && fetchedRef.current)) {
    return (
      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">{guidedCopy.authority.noMatchHeading}</h2>
        <ErrorState>{guidedCopy.authority.noMatchBody}</ErrorState>
        <Link
          href="/contact-us"
          className="inline-block rounded-full border border-[color:var(--color-border-warm)] px-4 py-2 font-semibold text-[color:var(--color-ink-soft)] hover:border-[color:var(--color-navy)]"
        >
          {guidedCopy.authority.noMatchCta}
        </Link>
        <AuthorityBrowser onSelect={confirmManualSelection} />
      </section>
    );
  }

  if (state.candidates.length === 1) {
    const candidate = state.candidates[0];
    const authority = getAuthorityById(candidate.authorityId);
    return (
      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">{guidedCopy.authority.heading}</h2>
        <AIInterpretationCard>
          <p className="font-semibold text-[color:var(--color-ink)]">{authority?.name ?? candidate.authorityId}</p>
          <p className="mt-2">{guidedCopy.authority.singleMatchBody}</p>
          <p className="mt-2">
            <span className="font-semibold">{guidedCopy.authority.reasonLabel}: </span>
            {candidate.reason}
          </p>
        </AIInterpretationCard>
        <button
          type="button"
          onClick={() => confirmSelection(candidate)}
          className="rounded-full bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white hover:bg-[color:var(--color-navy-hover)]"
        >
          {guidedCopy.authority.ctaPrimary}
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">{guidedCopy.authority.multiMatchHeading}</h2>
        <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">{guidedCopy.authority.multiMatchBody}</p>
      </div>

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
              <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
                <span className="font-semibold">{guidedCopy.authority.reasonLabel}: </span>
                {candidate.reason}
              </p>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={!selectedId}
        onClick={() => {
          const candidate = state.candidates.find((c) => c.authorityId === selectedId);
          if (candidate) confirmSelection(candidate);
        }}
        className="rounded-full bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white hover:bg-[color:var(--color-navy-hover)] disabled:opacity-50 disabled:hover:bg-[color:var(--color-navy)]"
      >
        {guidedCopy.authority.ctaPrimary}
      </button>
    </section>
  );
}