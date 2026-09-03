"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExpressSiteShell } from "@/components/express/ExpressSiteShell";
import { expressCopy } from "@/lib/content/express-copy";
import { searchAuthorities } from "@/lib/authorities/search";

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

  async function startTemplate(template: (typeof TEMPLATES)[number]) {
    setTemplateLoading(template.keyword);
    setError(null);
    try {
      const match = searchAuthorities(template.keyword, 1)[0];
      if (!match) {
        setError("No matching authority found for this template. Use Start draft instead.");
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
          questions: template.questions.map((text, i) => ({ id: `t-${i}`, text })),
        }),
      });
      const patchJson = await patchRes.json();
      if (!patchRes.ok) {
        setError(patchJson.error);
        return;
      }
      router.push(`/express/draft/${draftId}`);
    } finally {
      setTemplateLoading(null);
    }
  }

  return (
    <ExpressSiteShell stage="draft">
      <div className="max-w-xl">
        <h1 className="text-xl font-bold text-slate-900">{expressCopy.entry.heading}</h1>
        <p className="mt-1.5 text-sm text-slate-600">{expressCopy.entry.subheading}</p>

        {error && (
          <p className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <button
          type="button"
          onClick={start}
          disabled={starting}
          className="mt-6 rounded bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
        >
          {starting ? "Starting…" : expressCopy.entry.ctaPrimary}
        </button>

        <div className="mt-10 border-t border-slate-200 pt-6">
          <p className="text-sm font-semibold text-slate-900">{expressCopy.entry.demoHeading}</p>
          <p className="mt-1 text-xs text-slate-500">{expressCopy.entry.demoSubheading}</p>

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {TEMPLATES.map((t) => (
              <button
                key={t.keyword}
                type="button"
                onClick={() => startTemplate(t)}
                disabled={templateLoading !== null}
                className="rounded border border-slate-200 bg-white p-3 text-left text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 disabled:opacity-60"
              >
                {templateLoading === t.keyword ? "Preparing…" : t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </ExpressSiteShell>
  );
}