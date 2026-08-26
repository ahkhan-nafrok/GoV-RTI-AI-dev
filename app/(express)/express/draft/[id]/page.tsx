"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { expressCopy } from "@/lib/content/express-copy";
import { AuthorityBrowser } from "@/components/guided/shared/AuthorityBrowser";
import { getAuthorityById } from "@/lib/authorities/search";
import { ErrorState } from "@/components/ui";
import type { ExpressQuestion, ExpressStage } from "@/lib/validation/schema";
import type { Authority } from "@/lib/validation/schema";

type DraftState = {
  authorityId: string;
  questions: ExpressQuestion[];
  stage: ExpressStage;
};

const DEBOUNCE_MS = 600;

export default function ExpressDraftPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch(`/api/express/draft/${id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) {
          setError(json.error);
          return;
        }
        setDraft({ authorityId: json.draft.authorityId, questions: json.draft.questions, stage: json.draft.stage });
      });
  }, [id]);

  function persist(next: DraftState) {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(async () => {
      setSaving(true);
      try {
        const res = await fetch(`/api/express/draft/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ authorityId: next.authorityId, questions: next.questions }),
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error);
          return;
        }
        setLastSaved(new Date());
      } finally {
        setSaving(false);
      }
    }, DEBOUNCE_MS);
  }

  function setAuthority(authority: Authority) {
    if (!draft) return;
    const next = { ...draft, authorityId: authority.id, stage: "draft" as const };
    setDraft(next);
    persist(next);
  }

  function editQuestion(qid: string, text: string) {
    if (!draft) return;
    const next = { ...draft, questions: draft.questions.map((q) => (q.id === qid ? { ...q, text } : q)), stage: "draft" as const };
    setDraft(next);
    persist(next);
  }

  function addQuestion() {
    if (!draft) return;
    const next = {
      ...draft,
      questions: [...draft.questions, { id: crypto.randomUUID().slice(0, 8), text: "" }],
      stage: "draft" as const,
    };
    setDraft(next);
    persist(next);
  }

  function removeQuestion(qid: string) {
    if (!draft) return;
    const next = {
      ...draft,
      questions: draft.questions.filter((q) => q.id !== qid),
      stage: "draft" as const,
    };
    setDraft(next);
    persist(next);
  }

  async function continueToCheck() {
    const res = await fetch(`/api/express/check/${id}`, { method: "POST" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error);
      return;
    }
    router.push(`/express/check/${id}`);
  }

  if (error) return <ErrorState>{error}</ErrorState>;
  if (!draft) return <p className="text-sm text-slate-600">Loading…</p>;

  const authority = getAuthorityById(draft.authorityId);
  const canContinue = draft.authorityId.length > 0 && draft.questions.some((q) => q.text.trim().length > 0);

  return (
    <section className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-950">{expressCopy.draft.heading}</h1>
        <p className="mt-2 text-sm text-slate-600">{expressCopy.draft.subheading}</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-semibold text-slate-900">
          {authority ? authority.name : "Choose an authority"}
        </p>
        <div className="mt-3">
          <AuthorityBrowser onSelect={setAuthority} />
        </div>
      </div>

      <div className="space-y-3">
        {draft.questions.map((q) => (
          <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <textarea
              value={q.text}
              onChange={(e) => editQuestion(q.id, e.target.value)}
              rows={2}
              className="w-full resize-none rounded-lg border border-slate-300 p-2 text-sm outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              type="button"
              onClick={() => removeQuestion(q.id)}
              className="mt-2 text-xs font-semibold text-rose-700"
            >
              {expressCopy.draft.removeQuestion}
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addQuestion}
          className="rounded-lg border border-dashed border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600"
        >
          {expressCopy.draft.addQuestion}
        </button>
      </div>

      <p className="text-xs text-slate-500">
        {saving
          ? expressCopy.draft.saving
          : lastSaved
            ? `${expressCopy.draft.lastSavedPrefix} ${lastSaved.toLocaleTimeString()}`
            : ""}
      </p>

      <button
        type="button"
        onClick={continueToCheck}
        disabled={!canContinue}
        className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
      >
        {expressCopy.draft.ctaPrimary}
      </button>
    </section>
  );
}