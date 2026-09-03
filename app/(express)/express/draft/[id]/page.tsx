// app/(express)/express/draft/[id]/page.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ExpressSiteShell } from "@/components/express/ExpressSiteShell";
import { AuthorityPicker } from "@/components/express/AuthorityPicker";
import { expressCopy } from "@/lib/content/express-copy";
import { IconDraft } from "@/components/home/icons";
import type { ExpressQuestion, ExpressStage, Authority } from "@/lib/validation/schema";

type DraftState = {
  authorityId: string;
  questions: ExpressQuestion[];
  stage: ExpressStage;
};

const DEBOUNCE_MS = 600;
const CHECK_TIMEOUT_MS = 20_000;

export default function ExpressDraftPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const [continuing, setContinuing] = useState(false);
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
      } catch {
        // Autosave failure is non-blocking.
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
    const next = { ...draft, questions: draft.questions.filter((q) => q.id !== qid), stage: "draft" as const };
    setDraft(next);
    persist(next);
  }

  async function continueToCheck() {
    setContinuing(true);
    setError(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
    try {
      const res = await fetch(`/api/express/check/${id}`, { method: "POST", signal: controller.signal });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "We couldn't run the check. Please try again.");
        return;
      }
      router.push(`/express/check/${id}`);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("This is taking longer than expected. Please try again.");
      } else {
        setError("We couldn't reach the server. Check your connection and try again.");
      }
    } finally {
      clearTimeout(timer);
      setContinuing(false);
    }
  }

  if (error && !draft) {
    return (
      <ExpressSiteShell stage="draft">
        <p className="text-sm font-medium text-red-600">{error}</p>
      </ExpressSiteShell>
    );
  }
  if (!draft) {
    return (
      <ExpressSiteShell stage="draft">
        <p className="text-sm text-slate-500">Loading…</p>
      </ExpressSiteShell>
    );
  }

  const canContinue = draft.authorityId.length > 0 && draft.questions.some((q) => q.text.trim().length > 0);

  return (
    <ExpressSiteShell stage="draft">
      <div className="max-w-xl">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-700">
            <IconDraft className="size-5" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Express Filing</p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">{expressCopy.draft.heading}</h1>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-slate-600">{expressCopy.draft.subheading}</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            continueToCheck();
          }}
          className="mt-6 space-y-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          {/* Authority — plain labeled field, no boxed wrapper */}
          <div>
            <label className="block text-sm font-medium text-slate-900">
              <span className="text-red-600">*</span> {expressCopy.draft.authorityLabel}
            </label>
            <div className="mt-1.5 max-w-sm">
              <AuthorityPicker selectedId={draft.authorityId} onSelect={setAuthority} />
            </div>
          </div>

          {/* Questions — sequential plain fields, same visual weight as
              any other field on the form. No per-question card, no
              shaded background — this is what made it read as a
              form-builder tool instead of a real application. */}
          <div>
            <label className="block text-sm font-medium text-slate-900">
              <span className="text-red-600">*</span> {expressCopy.draft.questionsLabel}
            </label>
            <p className="mt-1 text-xs text-slate-500">
              Ask for recorded information — status, dates, copies of orders or correspondence.
            </p>

            <div className="mt-3 space-y-4">
              {draft.questions.map((q, i) => (
                <div key={q.id}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Question {i + 1}</span>
                    {draft.questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(q.id)}
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        {expressCopy.draft.removeQuestion}
                      </button>
                    )}
                  </div>
                  <textarea
                    value={q.text}
                    onChange={(e) => editQuestion(q.id, e.target.value)}
                    rows={2}
                    placeholder="e.g. What is the current status of my application?"
                    className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6 outline-none focus-visible:border-teal-600"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addQuestion}
              className="mt-3 text-sm font-semibold text-teal-700 hover:underline"
            >
              + {expressCopy.draft.addQuestion}
            </button>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
              {error}
            </p>
          )}

          <p className="text-xs font-medium text-slate-400">
            {saving ? expressCopy.draft.saving : lastSaved ? `${expressCopy.draft.lastSavedPrefix} ${lastSaved.toLocaleTimeString()}` : ""}
          </p>

          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push("/express")}
              className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-600 transition-colors hover:border-teal-700 hover:text-teal-700"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={!canContinue || continuing}
              className={`rounded-full px-6 py-3 text-sm font-semibold transition-colors ${
                !canContinue || continuing
                  ? "bg-slate-200 text-slate-400"
                  : "bg-teal-700 text-white hover:bg-teal-800"
              }`}
            >
              {continuing ? "Checking…" : expressCopy.draft.ctaPrimary}
            </button>
          </div>
        </form>
      </div>
    </ExpressSiteShell>
  );
}