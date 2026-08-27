"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import { ErrorState, LoadingButtonLabel } from "@/components/ui";
import { IconArrow, IconDraft, IconEducation, IconPension, IconSparkle } from "@/components/home/icons";
import { searchAuthorities } from "@/lib/authorities/search";

/**
 * Retheme note: start() — POST /api/express/draft, then push to the
 * new draft's page — is unchanged.
 *
 * ADDITIVE (flagged): the "Try a demo" section is new. Each card
 * resolves a real authority at click time via searchAuthorities(),
 * the same lookup AuthorityBrowser already uses — no hardcoded
 * authority IDs, so this can't drift from lib/authorities/authorities.ts.
 * It creates a draft (existing endpoint), PATCHes it with the resolved
 * authorityId + preset example questions (existing endpoint, same
 * shape the draft page already sends on every edit), then lands on
 * the draft page pre-filled and still fully editable — nothing is
 * auto-submitted.
 */

const DEMO_SCENARIOS = [
  {
    icon: IconDraft,
    keyword: "passport",
    label: "Passport application delay",
    questions: [
      "What is the current status of my passport application?",
      "What are the reasons for the delay beyond the standard processing time?",
    ],
  },
  {
    icon: IconPension,
    keyword: "EPFO",
    label: "PF withdrawal pending",
    questions: [
      "What is the current status of my PF withdrawal claim?",
      "What documents, if any, are pending from my end?",
    ],
  },
  {
    icon: IconEducation,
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
  const [demoLoadingKeyword, setDemoLoadingKeyword] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch("/api/express/draft", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error);
        return;
      }
      router.push(`/express/draft/${json.draft.id}`);
    } finally {
      setStarting(false);
    }
  }

  async function startDemo(scenario: (typeof DEMO_SCENARIOS)[number]) {
    setDemoLoadingKeyword(scenario.keyword);
    setError(null);
    try {
      const match = searchAuthorities(scenario.keyword, 1)[0];
      if (!match) {
        setError("Couldn't find a matching authority for this demo. Try Start draft instead.");
        return;
      }

      const createRes = await fetch("/api/express/draft", { method: "POST" });
      const createJson = await createRes.json();
      if (!createRes.ok) {
        setError(createJson.error);
        return;
      }
      const draftId = createJson.draft.id as string;

      const patchRes = await fetch(`/api/express/draft/${draftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorityId: match.id,
          questions: scenario.questions.map((text, i) => ({ id: `demo-${i}`, text })),
        }),
      });
      const patchJson = await patchRes.json();
      if (!patchRes.ok) {
        setError(patchJson.error);
        return;
      }

      router.push(`/express/draft/${draftId}`);
    } finally {
      setDemoLoadingKeyword(null);
    }
  }

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Express" }]} />
      <PageHeader eyebrow="Beta" title="Express">
        <p>
          For people who already know RTI. Choose the authority yourself, write your own questions, and get a
          quick AI check that your chosen office is a plausible fit — no guided walkthrough.
        </p>
      </PageHeader>

      <div className="mt-8 max-w-2xl rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 shadow-sm sm:p-8">
        {error && (
          <div className="mb-5">
            <ErrorState>{error}</ErrorState>
          </div>
        )}
        <h2 className="text-lg font-semibold text-[color:var(--color-ink)]">Start from scratch</h2>
        <p className="mt-1.5 text-sm text-[color:var(--color-ink-soft)]">
          Pick your own authority and write your own questions from an empty draft.
        </p>
        <button
          type="button"
          onClick={start}
          disabled={starting}
          className="mt-4 rounded-full bg-[color:var(--color-navy)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] disabled:opacity-60 disabled:hover:bg-[color:var(--color-navy)]"
        >
          {starting ? <LoadingButtonLabel label="Starting…" /> : "Start draft"}
        </button>
      </div>

      <div className="mt-8 max-w-2xl">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-[color:var(--color-navy)]">
          <IconSparkle className="size-4 text-[color:var(--color-saffron)]" />
          Or try a demo
        </p>
        <p className="mt-1.5 text-sm text-[color:var(--color-ink-soft)]">
          Jumps straight to a pre-filled draft for a common scenario — you can edit everything before filing.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {DEMO_SCENARIOS.map((scenario) => {
            const Icon = scenario.icon;
            const isLoading = demoLoadingKeyword === scenario.keyword;
            return (
              <button
                key={scenario.keyword}
                type="button"
                onClick={() => startDemo(scenario)}
                disabled={demoLoadingKeyword !== null}
                className="group flex flex-col rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-4 text-left transition-colors hover:border-[color:var(--color-navy)] hover:bg-[color:var(--color-navy-soft)] disabled:opacity-60"
              >
                <span className="grid size-9 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)] group-hover:bg-[color:var(--color-navy)] group-hover:text-white">
                  <Icon className="size-4" />
                </span>
                <p className="mt-3 flex-1 text-sm font-semibold text-[color:var(--color-ink)]">{scenario.label}</p>
                <span className="mt-2 flex items-center gap-1 text-xs font-semibold text-[color:var(--color-ink-faint)] group-hover:text-[color:var(--color-navy)]">
                  {isLoading ? "Preparing…" : "Try this"}
                  {!isLoading && <IconArrow className="size-3.5 transition-transform group-hover:translate-x-1" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}