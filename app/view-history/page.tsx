"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import { StatusBadge, ErrorState, EmptyState, Spinner } from "@/components/ui";
import { IconArrow, IconLandmark } from "@/components/home/icons";
import { STATUS_LABELS } from "@/lib/content/status-labels";

/**
 * Rewritten from a hardcoded 3-item array to a real list backed by
 * /api/case-history. Matches the real portal's actual division of
 * labor: View Status = look up one thing you know the ID for, View
 * History = everything filed under this identity, in one table.
 *
 * No OTP gate here (this is a demo with no real citizen identity to
 * gate against) — every seeded case is shown, same as View Status's
 * demo picker shows all 10. This is the SAME 10 seeded cases as View
 * Status, not a separate dataset — see scripts/seed-demo-cases.ts.
 *
 * KNOWN GAP (unchanged): the row link assumes a route at /cases/[id].
 *
 * Retheme note: the fetch effect and HistoryItem shape are unchanged.
 * ONE ADDITIVE CHANGE flagged explicitly: a local `loading` boolean,
 * defaulting true and set false in the fetch's .then/.catch, so the
 * page shows a themed loading state instead of a blank gap between
 * mount and the response landing — the original had no loading UI at
 * all (items stayed null with no error, rendering nothing).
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
};

export default function ViewHistoryPage() {
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/case-history")
      .then((res) => res.json())
      .then((json) => {
        if (json.error) setError(json.error);
        else setItems(json.items);
      })
      .catch(() => setError("Couldn't load your application history. Please try again."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "View history" }]} />
      <PageHeader title="Your RTI applications">
        <p>Every application filed, in one place — official status and a plain-language summary for each.</p>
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
              className="group block rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 shadow-sm transition-colors hover:border-[color:var(--color-navy)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
                    <IconLandmark className="size-4" />
                  </span>
                  <div>
                    <p className="font-mono-num text-xs text-[color:var(--color-ink-faint)]">
                      {item.registrationNumber}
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