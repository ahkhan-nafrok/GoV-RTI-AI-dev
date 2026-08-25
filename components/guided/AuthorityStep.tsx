"use client";

import { useEffect, useRef, useState, type Dispatch } from "react";
import Link from "next/link";
import { AIInterpretationCard, ErrorState } from "@/components/ui";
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

/**
 * FIXES the old component's silent `candidates[0]` selection. When more
 * than one candidate comes back, the citizen must actively pick one —
 * nothing is auto-selected. When exactly one comes back, it's shown
 * with its reasoning and a single continue action (still a deliberate
 * click, not an invisible default).
 */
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
    // Fetch once per stage entry. Guards against re-fetching on every
    // re-render, but a fresh mount (e.g. re-entering this stage) will
    // fetch again — candidates aren't cached across stage re-entry.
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
    // Not an AI match — confidence: "low" and the reason string say so
    // explicitly, so nothing downstream (DraftAndCheckStep, generated
    // request copy, etc.) can be mistaken for an AI-endorsed pick.
    confirmSelection({
      authorityId: authority.id,
      confidence: "low",
      reason: guidedCopy.authority.manualPickReason,
    });
  }

  if (state.loading) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-950">{guidedCopy.authority.heading}</h2>
        <p className="mt-3 text-sm text-slate-600">Finding the right office…</p>
      </section>
    );
  }

  if (state.stageError) {
    return (
      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-950">{guidedCopy.authority.heading}</h2>
        <StageError message={state.stageError} onRetry={fetchCandidates} />
      </section>
    );
  }

  if (state.noConfidentMatch || (state.candidates.length === 0 && fetchedRef.current)) {
    return (
      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-slate-950">{guidedCopy.authority.noMatchHeading}</h2>
        <ErrorState>{guidedCopy.authority.noMatchBody}</ErrorState>
        <Link
          href="/contact-us"
          className="inline-block rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
        >
          {guidedCopy.authority.noMatchCta}
        </Link>
        <AuthorityBrowser onSelect={confirmManualSelection} />
      </section>
    );
  }

  // Single confident match — show it, one deliberate continue click.
  if (state.candidates.length === 1) {
    const candidate = state.candidates[0];
    const authority = getAuthorityById(candidate.authorityId);
    return (
      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-slate-950">{guidedCopy.authority.heading}</h2>
        <AIInterpretationCard>
          <p className="font-semibold text-slate-950">{authority?.name ?? candidate.authorityId}</p>
          <p className="mt-2">{guidedCopy.authority.singleMatchBody}</p>
          <p className="mt-2">
            <span className="font-semibold">{guidedCopy.authority.reasonLabel}: </span>
            {candidate.reason}
          </p>
        </AIInterpretationCard>
        <button
          type="button"
          onClick={() => confirmSelection(candidate)}
          className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white"
        >
          {guidedCopy.authority.ctaPrimary}
        </button>
      </section>
    );
  }

  // Multiple candidates — citizen must actively pick. Nothing pre-selected.
  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">{guidedCopy.authority.multiMatchHeading}</h2>
        <p className="mt-2 text-sm text-slate-600">{guidedCopy.authority.multiMatchBody}</p>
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
              className={`rounded-xl border p-4 text-left transition ${
                isSelected ? "border-teal-700 bg-teal-50 ring-2 ring-teal-600" : "border-slate-200 bg-white hover:border-teal-300"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-slate-950">{authority?.name ?? candidate.authorityId}</p>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {CONFIDENCE_LABEL[candidate.confidence]}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-600">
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
        className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
      >
        {guidedCopy.authority.ctaPrimary}
      </button>
    </section>
  );
}