"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppShell, Breadcrumbs } from "@/components/site-shell";
import { ExpressStageIndicator } from "@/components/express/ExpressStageIndicator";
import { expressCopy } from "@/lib/content/express-copy";
import { IconCheck } from "@/components/home/icons";
import { bandwidthEngine } from "@/lib/bandwidth/engine";

/** INSTRUMENTED — this is the finalize call, a named "filing POST" priority. Logic unchanged, still idempotent. */
function ConfirmationContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "done"; registrationNumber: string }
  >({ status: "loading" });

  useEffect(() => {
    bandwidthEngine
      .measureFetch(`/api/express/file/${id}`, { method: "POST" })
      .then(async ({ response }) => {
        const json = await response.json();
        if (response.status === 401) {
          router.replace(`/login?returnTo=${encodeURIComponent(`/express/file/${id}`)}`);
          return;
        }
        if (!response.ok) {
          setState({ status: "error", message: json.error ?? "We couldn't file this. Please try again." });
          return;
        }
        setState({ status: "done", registrationNumber: json.registrationNumber });
      })
      .catch(() => setState({ status: "error", message: "We couldn't file this. Please try again." }));
  }, [id, router]);

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Express", href: "/express" }, { label: "Filed" }]} />
      <ExpressStageIndicator stage="filed" />

      {state.status === "loading" && <p className="text-sm text-[color:var(--color-ink-faint)]">Filing…</p>}
      {state.status === "error" && <p className="text-sm font-medium text-[color:var(--color-error)]">{state.message}</p>}
      {state.status === "done" && (
        <div className="max-w-md rounded-2xl border border-[color:var(--color-ashoka)]/20 bg-[color:var(--color-ashoka-soft)] p-6 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-[color:var(--color-ashoka)] text-white">
            <IconCheck className="size-6" />
          </span>
          <p className="mt-4 text-lg font-bold text-[color:var(--color-ink)]">{expressCopy.confirmation.heading}</p>
          <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">{expressCopy.confirmation.demoNotice}</p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[color:var(--color-ink-faint)]">
            {expressCopy.confirmation.registrationLabel}
          </p>
          <p className="font-mono-num mt-1 text-lg font-bold text-[color:var(--color-navy)]">{state.registrationNumber}</p>
          <div className="mt-5 flex justify-center gap-3">
            <a
              href="/view-status"
              className="rounded-full border border-[color:var(--color-border-warm)] px-5 py-2.5 text-sm font-semibold text-[color:var(--color-navy)] no-underline transition-colors hover:bg-[color:var(--color-navy-soft)]"
            >
              {expressCopy.confirmation.trackStatus}
            </a>
            <a
              href="/"
              className="rounded-full bg-[color:var(--color-navy)] px-5 py-2.5 text-sm font-semibold text-white no-underline transition-colors hover:bg-[color:var(--color-navy-hover)]"
            >
              {expressCopy.confirmation.home}
            </a>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function ExpressConfirmationPage() {
  return (
    <Suspense fallback={null}>
      <ConfirmationContent />
    </Suspense>
  );
}
