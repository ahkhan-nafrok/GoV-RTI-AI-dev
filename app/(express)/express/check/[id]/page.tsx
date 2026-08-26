"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { expressCopy } from "@/lib/content/express-copy";
import { AIInterpretationCard, ErrorState } from "@/components/ui";
import { getAuthorityById } from "@/lib/authorities/search";
import type { ExpressAuthorityFit, ExpressStage } from "@/lib/validation/schema";

export default function ExpressCheckPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [stage, setStage] = useState<ExpressStage | null>(null);
  const [authorityId, setAuthorityId] = useState<string>("");
  const [fit, setFit] = useState<ExpressAuthorityFit | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const navEntry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const isReload = navEntry?.type === "reload";

    fetch(`/api/express/draft/${id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) {
          setError(json.error);
          return;
        }
        const draft = json.draft;
        // Reload always bounces to draft unless already filed — a
        // checked result is only meaningful within the live session.
        // A direct nav here before any check has run does the same,
        // regardless of reload — there's nothing to show.
        if (draft.stage === "draft" || (isReload && draft.stage !== "submitted")) {
          router.replace(`/express/draft/${id}`);
          return;
        }
        setStage(draft.stage);
        setAuthorityId(draft.authorityId);
        setFit(draft.authorityFit);
      });
  }, [id, router]);

async function useSuggested() {
  if (!fit?.suggestedAuthorityId) return;
  const current = await fetch(`/api/express/draft/${id}`).then((r) => r.json());
  if (current.error) {
    setError(current.error);
    return;
  }
  await fetch(`/api/express/draft/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ authorityId: fit.suggestedAuthorityId, questions: current.draft.questions }),
  });
  // Editing authorityId demotes stage back to "draft" server-side by
  // design (updateExpressDraft) — an edited draft must re-earn its
  // check. Navigating to draft here is correct, not a workaround.
  router.push(`/express/draft/${id}`);
}

  async function keepMine() {
    await fetch(`/api/express/check/${id}/override`, { method: "POST" });
    setAcknowledged(true);
  }

  if (error) return <ErrorState>{error}</ErrorState>;
  if (!stage || !fit) return <p className="text-sm text-slate-600">Checking…</p>;

  const authority = getAuthorityById(authorityId);
  const canProceed = fit.matches || acknowledged;

  return (
    <section className="max-w-2xl space-y-6">
      <h1 className="text-lg font-semibold text-slate-950">{expressCopy.check.heading}</h1>

      <AIInterpretationCard>
        <p className="font-semibold text-slate-950">
          {fit.matches ? expressCopy.check.matchGoodHeading : expressCopy.check.matchBadHeading}
        </p>
        <p className="mt-2">{authority?.name ?? authorityId}</p>
        <p className="mt-2">{fit.reason}</p>
      </AIInterpretationCard>

      {!fit.matches && (
        <div className="flex flex-wrap gap-3">
          {fit.suggestedAuthorityId && (
            <button
              type="button"
              onClick={useSuggested}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white"
            >
              {expressCopy.check.useSuggested}: {getAuthorityById(fit.suggestedAuthorityId)?.name}
            </button>
          )}
          <button
            type="button"
            onClick={keepMine}
            disabled={acknowledged}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
          >
            {acknowledged ? "Kept — you can proceed" : expressCopy.check.keepMine}
          </button>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.push(`/express/draft/${id}`)}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
        >
          {expressCopy.check.backToDraft}
        </button>
        <button
          type="button"
          onClick={() => router.push(`/express/file/${id}`)}
          disabled={!canProceed}
          className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {expressCopy.check.ctaPrimary}
        </button>
      </div>
    </section>
  );
}