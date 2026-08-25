"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import { StatusBadge, ErrorState, EmptyState } from "@/components/ui";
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
 * KNOWN GAP: the row link below assumes a route at /cases/[id]. That
 * page reportedly already exists (Overview / Status / Response / Next
 * action tabs) but its actual file contents haven't been confirmed
 * against this link shape yet — verify before relying on it in a demo.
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

  useEffect(() => {
    fetch("/api/case-history")
      .then((res) => res.json())
      .then((json) => {
        if (json.error) setError(json.error);
        else setItems(json.items);
      })
      .catch(() => setError("Couldn't load your application history. Please try again."));
  }, []);

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "View history" }]} />
      <PageHeader title="Your RTI applications">
        <p>Every application filed, in one place — official status and a plain-language summary for each.</p>
      </PageHeader>

      {error && (
        <div className="mt-6 max-w-3xl">
          <ErrorState>{error}</ErrorState>
        </div>
      )}

      {items && items.length === 0 && (
        <div className="mt-6 max-w-3xl">
          <EmptyState title="No applications yet">Once you file a request, it will show up here.</EmptyState>
        </div>
      )}

      {items && items.length > 0 && (
        <div className="mt-6 grid max-w-3xl gap-3">
          {items.map((item) => (
            <Link
              key={item.submissionId}
              href={`/cases/${item.submissionId}`}
              className="block rounded-xl border bg-white p-4 hover:border-teal-300 hover:bg-teal-50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-mono text-slate-500">{item.registrationNumber}</p>
                  <p className="mt-1 font-semibold text-slate-900">{item.authorityName}</p>
                </div>
                <StatusBadge status={STATUS_LABELS[item.officialStatus] ?? item.officialStatus} />
              </div>

              {item.summary && <p className="mt-2 text-sm text-slate-700">{item.summary}</p>}

              {!item.summary && !item.deadline.isOverdue && (
                <p className="mt-2 text-sm text-slate-500">
                  {item.deadline.daysRemaining} of 30 days remaining before the reply deadline.
                </p>
              )}

              {item.hasResponse && item.nextAction && (
                <p className="mt-2 text-sm font-medium text-teal-800">Next: {item.nextAction}</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}