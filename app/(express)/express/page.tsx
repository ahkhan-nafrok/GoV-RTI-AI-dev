"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell, Breadcrumbs } from "@/components/site-shell";
import { ExpressStageIndicator } from "@/components/express/ExpressStageIndicator";
import { expressCopy } from "@/lib/content/express-copy";
import { searchAuthorities } from "@/lib/authorities/search";
import { bandwidthEngine } from "@/lib/bandwidth/engine";
/** SHELL SWAP: ExpressSiteShell -> AppShell + ExpressStageIndicator. Logic unchanged.
 *  REDESIGN PASS: primary "Start draft" CTA now uses gradient-cta-btn instead of a
 *  flat bg-navy/hover:bg-navy-hover pair. Template picker cards stay as flat outline
 *  cards — secondary/browse actions, not the primary CTA.
 */

const TEMPLATES = [
  {
    keyword: "passport",
    label: "Passport application delay",
    questions: [
      "What is the current status of my passport application?",
      "What are the reasons for the delay beyond the standard processing time?",
    ],
  },
  {
    keyword: "EPFO",
    label: "PF withdrawal pending",
    questions: [
      "What is the current status of my PF withdrawal claim?",
      "What documents, if any, are pending from my end?",
    ],
  },
  {
    keyword: "scholarship",
    label: "Scholarship not disbursed",
    questions: [
      "Has my scholarship application been approved or rejected, and on what date?",
      "If approved, when is the amount expected to be disbursed?",
    ],
  },
] as const;

export default function ExpressPage() {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [templateLoading, setTemplateLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

async function start() {
  setStarting(true);
  setError(null);
  try {
    const { response } = await bandwidthEngine.measureFetch("/api/express/draft", { method: "POST" });
    const json = await response.json();
    if (!response.ok) {
      setError(json.error);
      return;
    }
    router.push(`/express/draft/${json.draft.id}`);
  } finally {
    setStarting(false);
  }
}

async function startTemplate(template: (typeof TEMPLATES)[number]) {
  setTemplateLoading(template.keyword);
  setError(null);
  try {
    const match = searchAuthorities(template.keyword, 1)[0];
    if (!match) {
      setError("No matching authority found for this template. Use Start draft instead.");
      return;
    }
    const { response: createResponse } = await bandwidthEngine.measureFetch("/api/express/draft", { method: "POST" });
    const createJson = await createResponse.json();
    if (!createResponse.ok) {
      setError(createJson.error);
      return;
    }
    const draftId = createJson.draft.id as string;

    const { response: patchResponse } = await bandwidthEngine.measureFetch(`/api/express/draft/${draftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authorityId: match.id,
        questions: template.questions.map((text, i) => ({ id: `t-${i}`, text })),
      }),
    });
    const patchJson = await patchResponse.json();
    if (!patchResponse.ok) {
      setError(patchJson.error);
      return;
    }
    router.push(`/express/draft/${draftId}`);
  } finally {
    setTemplateLoading(null);
  }
}
  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Express" }]} />
      <ExpressStageIndicator stage="draft" />

      <div className="max-w-xl">
        <h1 className="text-xl font-bold text-[color:var(--color-ink)]">{expressCopy.entry.heading}</h1>
        <p className="mt-1.5 text-sm text-[color:var(--color-ink-soft)]">{expressCopy.entry.subheading}</p>

        {error && (
          <p className="mt-4 rounded border border-[color:var(--color-error)]/25 bg-[color:var(--color-error-soft)] px-3 py-2 text-sm text-[color:var(--color-error)]">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={start}
          disabled={starting}
          className="gradient-cta-btn mt-6 rounded-full px-6 py-3 text-sm font-semibold text-white transition-colors disabled:opacity-60"
        >
          {starting ? "Starting…" : expressCopy.entry.ctaPrimary}
        </button>

        <div className="mt-10 border-t border-[color:var(--color-border-warm)] pt-6">
          <p className="text-sm font-semibold text-[color:var(--color-ink)]">{expressCopy.entry.demoHeading}</p>
          <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">{expressCopy.entry.demoSubheading}</p>

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {TEMPLATES.map((t) => (
              <button
                key={t.keyword}
                type="button"
                onClick={() => startTemplate(t)}
                disabled={templateLoading !== null}
                className="rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-3 text-left text-xs font-medium text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] disabled:opacity-60"
              >
                {templateLoading === t.keyword ? "Preparing…" : t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}