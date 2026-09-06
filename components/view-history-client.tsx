"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import { StatusBadge, ErrorState, EmptyState, Spinner } from "@/components/ui";
import { IconArrow, IconLandmark } from "@/components/home/icons";
import { STATUS_LABELS } from "@/lib/content/status-labels";
import { MODE_CLASSES } from "@/components/ui";
/**
 * Extracted out of app/view-history/page.tsx so that file can be an
 * async Server Component doing the session check (redirect to /login
 * if signed out) while this stays a client component for the fetch +
 * interactive list. Functionally the same list this app has had since
 * the /api/case-history rewrite, plus:
 *
 * - citizenName prop, shown in the page header ("Signed in as X"),
 *   matching the pattern every other login-gated page in this app uses
 *   (file-rti-form-client.tsx, ExpressFileFormClient.tsx, etc).
 * - isDemo badge per row — /api/case-history now returns a mix of this
 *   citizen's own real filings and the seeded demo cases (citizenId
 *   IS NULL); demo rows are tagged "Demo case" so nothing here could
 *   be mistaken for something the citizen actually filed.
 * - 401 handling: if the session expires mid-browse, redirect to
 *   login instead of showing a raw error — the page-level gate only
 *   catches this on the initial load, not a stale client session.
 *
 * The stale "KNOWN GAP: the row link assumes a route at /cases/[id]"
 * comment from the previous version is removed — that route has
 * existed and worked (app/cases/[id]/page.tsx) since before this file
 * was split out.
 */

type HistoryItem = {
  submissionId: string;
  registrationNumber: string;
  authorityName: string;
  submittedAt: string;
  officialStatus: string;
  deadline: { daysElapsed: number; daysRemaining: number; isOverdue: boolean };
  hasResponse: boolean;
  summary: string | null;
  nextAction: string | null;
  isDemo: boolean;
};

export function ViewHistoryClient({ citizenName }: { citizenName: string }) {
  const router = useRouter();
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/case-history")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace(`/login?returnTo=${encodeURIComponent("/view-history")}`);
          return;
        }
        const json = await res.json();
        if (json.error) setError(json.error);
        else setItems(json.items);
      })
      .catch(() => setError("Couldn't load your application history. Please try again."))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "View history" }]} />
      <PageHeader title="Your RTI applications">
        <p>
          Signed in as {citizenName}. Every application filed under your account, plus a set of demo cases showing
          the range of outcomes — official status and a plain-language summary for each.
        </p>
      </PageHeader>

      {loading && (
        <div className="mt-8 flex max-w-3xl items-center gap-2.5 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-5 py-4 text-sm font-medium text-[color:var(--color-ink-soft)]">
          <Spinner className="size-4 text-[color:var(--color-navy)]" />
          Loading your applications…
        </div>
      )}

      {!loading && error && (
        <div className="mt-8 max-w-3xl">
          <ErrorState>{error}</ErrorState>
        </div>
      )}

      {!loading && items && items.length === 0 && (
        <div className="mt-8 max-w-3xl">
          <EmptyState title="No applications yet">Once you file a request, it will show up here.</EmptyState>
        </div>
      )}

      {!loading && items && items.length > 0 && (
        <div className="mt-8 grid max-w-3xl gap-3">
          {items.map((item) => (
           <Link
  key={item.submissionId}
  href={`/cases/${item.submissionId}`}
  className={`group block rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 transition-colors hover:border-[color:var(--color-navy)] ${MODE_CLASSES.surfaceShadow}`}
>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
                    <IconLandmark className="size-4" />
                  </span>
                  <div>
                    <p className="flex items-center gap-2 font-mono-num text-xs text-[color:var(--color-ink-faint)]">
                      {item.registrationNumber}
                      {item.isDemo && (
                        <span className="rounded-full border border-[color:var(--color-saffron)]/40 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[color:var(--color-saffron)]">
                          Demo case
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 font-semibold text-[color:var(--color-ink)]">{item.authorityName}</p>
                  </div>
                </div>
                <StatusBadge status={STATUS_LABELS[item.officialStatus] ?? item.officialStatus} />
              </div>

              {item.summary && (
                <p className="mt-3 text-sm leading-6 text-[color:var(--color-ink-soft)]">{item.summary}</p>
              )}

              {!item.summary && !item.deadline.isOverdue && (
                <p className="mt-3 text-sm text-[color:var(--color-ink-faint)]">
                  {item.deadline.daysRemaining} of 30 days remaining before the reply deadline.
                </p>
              )}

              {!item.summary && item.deadline.isOverdue && (
                <p className="mt-3 text-sm font-medium text-[color:var(--color-error)]">
                  Past the 30-day reply deadline.
                </p>
              )}

              {item.hasResponse && item.nextAction && (
                <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-[color:var(--color-ashoka)]">
                  Next: {item.nextAction}
                  <IconArrow className="size-3.5 transition-transform group-hover:translate-x-1" />
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}