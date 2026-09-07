// app/(express)/express/draft/[id]/page.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppShell, Breadcrumbs } from "@/components/site-shell";
import { ExpressStageIndicator } from "@/components/express/ExpressStageIndicator";
import { AuthorityPicker } from "@/components/express/AuthorityPicker";
import { expressCopy } from "@/lib/content/express-copy";
import { IconDraft } from "@/components/home/icons";
import { bandwidthEngine } from "@/lib/bandwidth/engine";
import type { ExpressQuestion, ExpressStage, Authority } from "@/lib/validation/schema";
import { MODE_CLASSES } from "@/components/ui";
/**
 * INSTRUMENTED (CODEBASE_AUDIT_AND_MIGRATION_PLAN.md §9 step 4 /
 * DUAL_UI_BANDWIDTH_ENGINE.md §3.1): every fetch() here is now wrapped
 * in bandwidthEngine.measureFetch() — draft save and Check submit are
 * named explicitly in the audit as priority instrumentation points.
 * The engine's guard rule (locked sessions measure nothing) is handled
 * INSIDE measureFetch itself — no branching needed at call sites.
 * Response handling and all other logic is byte-identical to before.
 *
 * REDESIGN PASS: the enabled state of the bottom submit button now
 * uses gradient-cta-btn instead of a flat bg-navy/hover:bg-navy-hover
 * pair. The disabled state (bg-border-warm/text-ink-faint) is
 * unchanged — that's a "can't proceed yet" signal, not a CTA, and
 * should stay visually flat in both modes.
 */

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
  const latestDraft = useRef<DraftState | null>(null);

  useEffect(() => {
    bandwidthEngine
      .measureFetch(`/api/express/draft/${id}`)
      .then(({ response }) => response.json())
      .then((json) => {
        if (json.error) {
          setError(json.error);
          return;
        }
        const loaded = { authorityId: json.draft.authorityId, questions: json.draft.questions, stage: json.draft.stage };
        setDraft(loaded);
        latestDraft.current = loaded;
      });
  }, [id]);

  async function saveNow(next: DraftState): Promise<boolean> {
    try {
      const { response } = await bandwidthEngine.measureFetch(`/api/express/draft/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorityId: next.authorityId, questions: next.questions }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error ?? "We couldn't save your draft. Please try again.");
        return false;
      }
      setLastSaved(new Date());
      return true;
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
      return false;
    }
  }

  function persist(next: DraftState) {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(async () => {
      setSaving(true);
      await saveNow(next);
      setSaving(false);
    }, DEBOUNCE_MS);
  }

  function setAuthority(authority: Authority) {
    if (!draft) return;
    const next = { ...draft, authorityId: authority.id, stage: "draft" as const };
    setDraft(next);
    latestDraft.current = next;
    persist(next);
  }

  function editQuestion(qid: string, text: string) {
    if (!draft) return;
    const next = { ...draft, questions: draft.questions.map((q) => (q.id === qid ? { ...q, text } : q)), stage: "draft" as const };
    setDraft(next);
    latestDraft.current = next;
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
    latestDraft.current = next;
    persist(next);
  }

  function removeQuestion(qid: string) {
    if (!draft) return;
    const next = { ...draft, questions: draft.questions.filter((q) => q.id !== qid), stage: "draft" as const };
    setDraft(next);
    latestDraft.current = next;
    persist(next);
  }

  async function continueToCheck() {
    setContinuing(true);
    setError(null);

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    }
    if (latestDraft.current) {
      setSaving(true);
      const ok = await saveNow(latestDraft.current);
      setSaving(false);
      if (!ok) {
        setContinuing(false);
        return;
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
    try {
      const { response } = await bandwidthEngine.measureFetch(`/api/express/check/${id}`, {
        method: "POST",
        signal: controller.signal,
      });
      const json = await response.json();
      if (!response.ok) {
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

  const shellWrap = (content: React.ReactNode) => (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Express", href: "/express" }, { label: "Draft" }]} />
      <ExpressStageIndicator stage="draft" />
      {content}
    </AppShell>
  );

  if (error && !draft) {
    return shellWrap(<p className="text-sm font-medium text-[color:var(--color-error)]">{error}</p>);
  }
  if (!draft) {
    return shellWrap(<p className="text-sm text-[color:var(--color-ink-faint)]">Loading…</p>);
  }

  const canContinue = draft.authorityId.length > 0 && draft.questions.some((q) => q.text.trim().length > 0);

  return shellWrap(
    <div className="max-w-xl">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconDraft className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">Express Filing</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">{expressCopy.draft.heading}</h1>
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-[color:var(--color-ink-soft)]">{expressCopy.draft.subheading}</p>

    <form
  onSubmit={(e) => { e.preventDefault(); continueToCheck(); }}
  className={`mt-6 space-y-7 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 sm:p-8 ${MODE_CLASSES.surfaceShadow}`}
>
        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> {expressCopy.draft.authorityLabel}
          </label>
          <div className="mt-1.5 max-w-sm">
            <AuthorityPicker selectedId={draft.authorityId} onSelect={setAuthority} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> {expressCopy.draft.questionsLabel}
          </label>
          <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">
            Ask for recorded information — status, dates, copies of orders or correspondence.
          </p>

          <div className="mt-3 space-y-4">
            {draft.questions.map((q, i) => (
              <div key={q.id}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[color:var(--color-ink-faint)]">Question {i + 1}</span>
                  {draft.questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeQuestion(q.id)}
                      className="text-xs font-semibold text-[color:var(--color-error)] hover:underline"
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
                  className="mt-1.5 w-full resize-y rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm leading-6 text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addQuestion}
            className="mt-3 text-sm font-semibold text-[color:var(--color-navy)] hover:underline"
          >
            + {expressCopy.draft.addQuestion}
          </button>
        </div>

        {error && (
          <p className="rounded-lg border border-[color:var(--color-error)]/25 bg-[color:var(--color-error-soft)] px-3.5 py-2.5 text-sm font-medium text-[color:var(--color-error)]">
            {error}
          </p>
        )}

        <p className="text-xs font-medium text-[color:var(--color-ink-faint)]">
          {saving ? expressCopy.draft.saving : lastSaved ? `${expressCopy.draft.lastSavedPrefix} ${lastSaved.toLocaleTimeString()}` : ""}
        </p>

        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.push("/express")}
            className="rounded-full border border-[color:var(--color-border-warm)] px-6 py-3 text-sm font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
          >
            Back
          </button>
          <button
            type="submit"
            disabled={!canContinue || continuing}
            className={`rounded-full px-6 py-3 text-sm font-semibold transition-colors ${
              !canContinue || continuing
                ? "bg-[color:var(--color-border-warm)] text-[color:var(--color-ink-faint)]"
                : "gradient-cta-btn text-white"
            }`}
          >
            {continuing ? "Checking…" : expressCopy.draft.ctaPrimary}
          </button>
        </div>
      </form>
    </div>,
  );
}