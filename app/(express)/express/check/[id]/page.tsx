// app/(express)/express/check/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ExpressSiteShell } from "@/components/express/ExpressSiteShell";
import { expressCopy } from "@/lib/content/express-copy";
import { getAuthorityById } from "@/lib/authorities/search";
import { IconShield } from "@/components/home/icons";
import type { ExpressAuthorityFit, ExpressStage } from "@/lib/validation/schema";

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
    fetch(`/api/express/draft/${id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) {
          setError(json.error);
          return;
        }
        const draftData = json.draft;

        // FIX (P8): previously also redirected to Draft on ANY reload
        // where stage !== "submitted" — that caught the perfectly valid
        // "checked" state too, bouncing a citizen who'd just finished
        // this step back to square one on a simple refresh, even though
        // nothing was actually lost server-side. The only state that
        // genuinely belongs back on Draft is "draft" itself.
        if (draftData.stage === "draft") {
          router.replace(`/express/draft/${id}`);
          return;
        }

        setStage(draftData.stage);
        setAuthorityId(draftData.authorityId);
        setFit(draftData.authorityFit);

        // FIX (N1): the server already knows whether this draft was
        // overridden (recordExpressOverride() persists it), but this
        // effect never read it back. Without this, refreshing the page
        // after clicking "Keep my selection" reset `acknowledged` to
        // false client-side, making canProceed go false again even
        // though the override was already saved — a citizen who'd
        // already cleared this step could get stuck on a reload.
        setAcknowledged(Boolean(draftData.overridden));
      })
      .catch(() => setError("We couldn't load this check. Please try again."));
  }, [id, router]);

  async function useSuggested() {
    if (!fit?.suggestedAuthorityId) return;
    setBusy(true);
    setError(null);
    try {
      const current = await fetch(`/api/express/draft/${id}`).then((r) => r.json());
      if (current.error) {
        setError(current.error);
        return;
      }
      const res = await fetch(`/api/express/draft/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorityId: fit.suggestedAuthorityId, questions: current.draft.questions }),
      });
      if (!res.ok) {
        const json = await res.json();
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
      const res = await fetch(`/api/express/check/${id}/override`, { method: "POST" });
      if (!res.ok) {
        const json = await res.json();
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

  if (error && !fit) {
    return (
      <ExpressSiteShell stage="check">
        <p className="text-sm font-medium text-red-600">{error}</p>
      </ExpressSiteShell>
    );
  }
  if (!stage || !fit) {
    return (
      <ExpressSiteShell stage="check">
        <p className="text-sm text-slate-500">Checking…</p>
      </ExpressSiteShell>
    );
  }

  const authority = getAuthorityById(authorityId);
  const canProceed = fit.matches || acknowledged;

  return (
    <ExpressSiteShell stage="check">
      <div className="max-w-xl space-y-6">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-700">
            <IconShield className="size-5" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Express Filing</p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">{expressCopy.check.heading}</h1>
          </div>
        </div>

        <div
          className={`rounded-xl border p-5 text-sm shadow-sm ${
            fit.matches ? "border-teal-200 bg-teal-50 text-teal-900" : "border-amber-200 bg-amber-50 text-amber-900"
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
                className="rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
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
                  ? "bg-slate-100 text-slate-400"
                  : "border border-slate-300 text-slate-700 hover:border-teal-700 hover:text-teal-700"
              }`}
            >
              {acknowledged ? expressCopy.check.keptLabel : expressCopy.check.keepMine}
            </button>
          </div>
        )}

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
            {error}
          </p>
        )}

        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.push(`/express/draft/${id}`)}
            className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-600 transition-colors hover:border-teal-700 hover:text-teal-700"
          >
            {expressCopy.check.backToDraft}
          </button>
          <button
            type="button"
            onClick={() => router.push(`/express/file/${id}`)}
            disabled={!canProceed}
            className={`rounded-full px-6 py-3 text-sm font-semibold transition-colors ${
              !canProceed ? "bg-slate-200 text-slate-400" : "bg-teal-700 text-white hover:bg-teal-800"
            }`}
          >
            {expressCopy.check.ctaPrimary}
          </button>
        </div>
      </div>
    </ExpressSiteShell>
  );
}