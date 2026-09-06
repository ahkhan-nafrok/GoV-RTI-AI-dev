// app/(express)/express/check/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppShell, Breadcrumbs } from "@/components/site-shell";
import { ExpressStageIndicator } from "@/components/express/ExpressStageIndicator";
import { expressCopy } from "@/lib/content/express-copy";
import { getAuthorityById } from "@/lib/authorities/search";
import { IconShield } from "@/components/home/icons";
import { bandwidthEngine } from "@/lib/bandwidth/engine";
import type { ExpressAuthorityFit, ExpressStage } from "@/lib/validation/schema";
import { MODE_CLASSES } from "@/components/ui";
/** INSTRUMENTED — see draft/[id]/page.tsx's header. Same pattern, all fetch() calls wrapped, logic unchanged. */

export default function ExpressCheckPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [stage, setStage] = useState<ExpressStage | null>(null);
  const [authorityId, setAuthorityId] = useState<string>("");
  const [fit, setFit] = useState<ExpressAuthorityFit | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    bandwidthEngine
      .measureFetch(`/api/express/draft/${id}`)
      .then(({ response }) => response.json())
      .then((json) => {
        if (json.error) {
          setError(json.error);
          return;
        }
        const draftData = json.draft;
        if (draftData.stage === "draft") {
          router.replace(`/express/draft/${id}`);
          return;
        }
        setStage(draftData.stage);
        setAuthorityId(draftData.authorityId);
        setFit(draftData.authorityFit);
        setAcknowledged(Boolean(draftData.overridden));
      })
      .catch(() => setError("We couldn't load this check. Please try again."));
  }, [id, router]);

  async function useSuggested() {
    if (!fit?.suggestedAuthorityId) return;
    setBusy(true);
    setError(null);
    try {
      const current = await bandwidthEngine
        .measureFetch(`/api/express/draft/${id}`)
        .then(({ response }) => response.json());
      if (current.error) {
        setError(current.error);
        return;
      }
      const { response } = await bandwidthEngine.measureFetch(`/api/express/draft/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorityId: fit.suggestedAuthorityId, questions: current.draft.questions }),
      });
      if (!response.ok) {
        const json = await response.json();
        setError(json.error ?? "We couldn't update the authority. Please try again.");
        return;
      }
      router.push(`/express/draft/${id}`);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function keepMine() {
    setBusy(true);
    setError(null);
    try {
      const { response } = await bandwidthEngine.measureFetch(`/api/express/check/${id}/override`, { method: "POST" });
      if (!response.ok) {
        const json = await response.json();
        setError(json.error ?? "We couldn't save that choice. Please try again.");
        return;
      }
      setAcknowledged(true);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const shellWrap = (content: React.ReactNode) => (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Express", href: "/express" }, { label: "Check" }]} />
      <ExpressStageIndicator stage="check" />
      {content}
    </AppShell>
  );

  if (error && !fit) {
    return shellWrap(<p className="text-sm font-medium text-[color:var(--color-error)]">{error}</p>);
  }
  if (!stage || !fit) {
    return shellWrap(<p className="text-sm text-[color:var(--color-ink-faint)]">Checking…</p>);
  }

  const authority = getAuthorityById(authorityId);
  const canProceed = fit.matches || acknowledged;

  return shellWrap(
    <div className="max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconShield className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">Express Filing</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">{expressCopy.check.heading}</h1>
        </div>
      </div>

  <div
  className={`rounded-xl border p-5 text-sm ${MODE_CLASSES.surfaceShadow} ${
    fit.matches
      ? "border-[color:var(--color-ashoka)]/20 bg-[color:var(--color-ashoka-soft)] text-[color:var(--color-ink)]"
      : "border-[color:var(--color-alert)]/20 bg-[color:var(--color-alert-soft)] text-[color:var(--color-ink)]"
  }`}
>
        <p className="font-semibold">
          {fit.matches ? expressCopy.check.matchGoodLabel : expressCopy.check.matchBadLabel} — {authority?.name ?? authorityId}
        </p>
        <p className="mt-1">{fit.reason}</p>
      </div>

      {!fit.matches && (
        <div className="flex flex-wrap gap-3">
          {fit.suggestedAuthorityId && (
            <button
              type="button"
              onClick={useSuggested}
              disabled={busy}
              className="rounded-full bg-[color:var(--color-navy)] px-4 py-2 text-sm font-semibold text-white hover:bg-[color:var(--color-navy-hover)] disabled:opacity-60"
            >
              {expressCopy.check.useSuggested}: {getAuthorityById(fit.suggestedAuthorityId)?.name}
            </button>
          )}
          <button
            type="button"
            onClick={keepMine}
            disabled={acknowledged || busy}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              acknowledged
                ? "bg-[color:var(--color-border-warm)] text-[color:var(--color-ink-faint)]"
                : "border border-[color:var(--color-border-warm)] text-[color:var(--color-ink-soft)] hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
            }`}
          >
            {acknowledged ? expressCopy.check.keptLabel : expressCopy.check.keepMine}
          </button>
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-[color:var(--color-error)]/25 bg-[color:var(--color-error-soft)] px-3.5 py-2.5 text-sm font-medium text-[color:var(--color-error)]">
          {error}
        </p>
      )}

      <div className="flex justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.push(`/express/draft/${id}`)}
          className="rounded-full border border-[color:var(--color-border-warm)] px-6 py-3 text-sm font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
        >
          {expressCopy.check.backToDraft}
        </button>
        <button
          type="button"
          onClick={() => router.push(`/express/file/${id}`)}
          disabled={!canProceed}
          className={`rounded-full px-6 py-3 text-sm font-semibold transition-colors ${
            !canProceed
              ? "bg-[color:var(--color-border-warm)] text-[color:var(--color-ink-faint)]"
              : "bg-[color:var(--color-navy)] text-white hover:bg-[color:var(--color-navy-hover)]"
          }`}
        >
          {expressCopy.check.ctaPrimary}
        </button>
      </div>
    </div>,
  );
}
