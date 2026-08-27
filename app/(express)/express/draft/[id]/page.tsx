"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { expressCopy } from "@/lib/content/express-copy";
import { authorities } from "@/lib/authorities/authorities";
import { searchAuthorities, getAuthorityById } from "@/lib/authorities/search";
import { ErrorState, LoadingButtonLabel, Spinner } from "@/components/ui";
import { IconArrow, IconLandmark, IconMessage } from "@/components/home/icons";
import type { ExpressQuestion, ExpressStage } from "@/lib/validation/schema";
import type { Authority } from "@/lib/validation/schema";

type DraftState = {
  authorityId: string;
  questions: ExpressQuestion[];
  stage: ExpressStage;
};

const DEBOUNCE_MS = 600;

/**
 * Retheme note: persist()/setAuthority()/editQuestion()/addQuestion()/
 * removeQuestion()/continueToCheck() and the debounce timer are all
 * unchanged — same endpoints, same payload shapes, same 600ms debounce.
 *
 * UX change (the one you asked for): the authority picker used to be
 * an always-open AuthorityBrowser card. It's now a closed-by-default
 * dropdown button that opens a search panel — same underlying
 * searchAuthorities()/authorities data as Guided's AuthorityBrowser,
 * just different chrome, built locally here so Guided's shared
 * component is untouched.
 */
function AuthorityDropdown({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (authority: Authority) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = selectedId ? getAuthorityById(selectedId) : null;
  const results = query.trim().length > 0 ? searchAuthorities(query.trim(), 8) : authorities;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-4 py-3 text-left text-sm transition-colors hover:border-[color:var(--color-navy)]"
      >
        <span className="flex items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
            <IconLandmark className="size-4" />
          </span>
          <span className={selected ? "font-semibold text-[color:var(--color-ink)]" : "text-[color:var(--color-ink-faint)]"}>
            {selected ? selected.name : "Choose an authority"}
          </span>
        </span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`size-4 shrink-0 text-[color:var(--color-ink-faint)] transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] shadow-lg">
          <div className="border-b border-[color:var(--color-border-warm)] p-3">
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search authorities…"
              className="w-full rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
            />
          </div>
          <div className="max-h-64 overflow-y-auto p-2">
            {results.length === 0 && (
              <p className="px-2 py-3 text-sm text-[color:var(--color-ink-faint)]">No authorities match.</p>
            )}
            {results.map((authority) => (
              <button
                key={authority.id}
                type="button"
                onClick={() => {
                  onSelect(authority);
                  setOpen(false);
                  setQuery("");
                }}
                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-[color:var(--color-navy-soft)] ${
                  authority.id === selectedId ? "bg-[color:var(--color-navy-soft)]" : ""
                }`}
              >
                <p className="font-semibold text-[color:var(--color-ink)]">{authority.name}</p>
                <p className="mt-0.5 text-xs text-[color:var(--color-ink-soft)]">{authority.scope}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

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
    setContinuing(true);
    setError(null);
    try {
      const res = await fetch(`/api/express/check/${id}`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error);
        return;
      }
      router.push(`/express/check/${id}`);
    } finally {
      setContinuing(false);
    }
  }

  if (error) return <ErrorState>{error}</ErrorState>;
  if (!draft) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-[color:var(--color-ink-soft)]">
        <Spinner className="size-4 text-[color:var(--color-navy)]" />
        Loading…
      </p>
    );
  }

  const canContinue = draft.authorityId.length > 0 && draft.questions.some((q) => q.text.trim().length > 0);

  return (
    <section className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-[color:var(--color-ink)]">{expressCopy.draft.heading}</h1>
        <p className="mt-1.5 text-sm text-[color:var(--color-ink-soft)]">{expressCopy.draft.subheading}</p>
      </div>

      <section className="rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 shadow-sm">
        <p className="flex items-center gap-2 text-sm font-semibold text-[color:var(--color-ink)]">
          <span className="grid size-5 place-items-center rounded-full bg-[color:var(--color-navy)] text-[10px] font-bold text-white">
            1
          </span>
          Choose the authority
        </p>
        <div className="mt-3">
          <AuthorityDropdown selectedId={draft.authorityId} onSelect={setAuthority} />
        </div>
      </section>

      <section className="rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 shadow-sm">
        <p className="flex items-center gap-2 text-sm font-semibold text-[color:var(--color-ink)]">
          <span className="grid size-5 place-items-center rounded-full bg-[color:var(--color-navy)] text-[10px] font-bold text-white">
            2
          </span>
          Your questions
        </p>

        <div className="mt-3 space-y-3">
          {draft.questions.map((q, i) => (
            <div key={q.id} className="rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-3.5">
              <div className="flex items-start gap-2.5">
                <span className="mt-2 grid size-5 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
                  <IconMessage className="size-3" />
                </span>
                <textarea
                  value={q.text}
                  onChange={(e) => editQuestion(q.id, e.target.value)}
                  rows={2}
                  placeholder={`Question ${i + 1}`}
                  className="w-full resize-none rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-2.5 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
                />
              </div>
              <button
                type="button"
                onClick={() => removeQuestion(q.id)}
                className="mt-2 ml-7 text-xs font-semibold text-[color:var(--color-error)] hover:underline"
              >
                {expressCopy.draft.removeQuestion}
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addQuestion}
            className="w-full rounded-xl border border-dashed border-[color:var(--color-border-warm)] px-4 py-3 text-sm font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
          >
            + {expressCopy.draft.addQuestion}
          </button>
        </div>
      </section>

      <div className="flex items-center justify-between gap-4">
        <p className="text-xs font-medium text-[color:var(--color-ink-faint)]">
          {saving
            ? "Saving…"
            : lastSaved
              ? `${expressCopy.draft.lastSavedPrefix} ${lastSaved.toLocaleTimeString()}`
              : ""}
        </p>
        <button
          type="button"
          onClick={continueToCheck}
          disabled={!canContinue || continuing}
          className="rounded-full bg-[color:var(--color-navy)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] disabled:opacity-50 disabled:hover:bg-[color:var(--color-navy)]"
        >
          {continuing ? (
            <LoadingButtonLabel label="Checking…" />
          ) : (
            <span className="flex items-center gap-1.5">
              {expressCopy.draft.ctaPrimary}
              <IconArrow className="size-4" />
            </span>
          )}
        </button>
      </div>
    </section>
  );
}