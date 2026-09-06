import type { CSSProperties, ReactNode } from "react";

/**
 * Mode-gated class name constants — import these instead of hardcoding
 * "surface-shadow" / "interactive-lift" / etc. strings elsewhere in the
 * app. One place to change if the utility class names ever change; also
 * makes every restyle-pass call site (Phase 9) self-documenting about
 * which pieces of a component are Light/Rich-gated vs. always-on.
 * Definitions live in app/globals.css.
 */
export const MODE_CLASSES = {
  /** Rich-only box-shadow. No-op (flat) in Light and in the no-data-mode fail-safe state. */
  surfaceShadow: "surface-shadow",
  /** Rich-only hover lift transform for clickable cards/tiles. */
  interactiveLift: "interactive-lift",
  /** Rich-only entrance animation for modals/dialogs. Instant, no motion, in Light and the fail-safe state. */
  modalPop: "modal-pop",
  /** Rich-only staggered fade-in for chip/pill rows. Instant, no motion, in Light and the fail-safe state. Pair with demoChipStyle(index) for the stagger offset. */
  demoChip: "demo-chip",
} as const;

/**
 * Inline style helper for MODE_CLASSES.demoChip — sets the CSS custom
 * property app/globals.css reads to offset each chip's animation delay
 * in Rich mode. A no-op in Light (the animation itself doesn't run
 * there), so this is safe to apply unconditionally at the call site.
 */
export function demoChipStyle(index: number): CSSProperties {
  return { ["--demo-chip-index" as string]: index } as CSSProperties;
}

export function StatusBadge({ status }: { status: string }) {
  const lower = status.toLowerCase();
  const tone = lower.includes("response")
    ? "bg-[color:var(--color-ashoka-soft)] text-[color:var(--color-ashoka)]"
    : lower.includes("appeal")
    ? "bg-[color:var(--color-alert-soft)] text-[color:var(--color-alert)]"
    : "bg-[color:var(--color-accent-blue-soft)] text-[color:var(--color-accent-blue)]";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{status}</span>;
}

function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M12 4v4M12 16v4M4 12h4M16 12h4M6.5 6.5l2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2" />
    </svg>
  );
}

/**
 * MODE-AWARE: gains .surface-shadow (CODEBASE_AUDIT_AND_MIGRATION_PLAN.md
 * §8 step 8) — flat/bordered in Light per DUAL_UI_BANDWIDTH_ENGINE.md §2,
 * elevated in Rich. This is the single attachment point: every card
 * variant below (OfficialSourceCard, AIInterpretationCard,
 * AIRecommendationCard) inherits this for free, and any future card
 * variant added here does too.
 */
function SourceCard({
  label,
  children,
  bg,
  border,
  text,
  showIcon,
}: {
  label: string;
  children: ReactNode;
  bg: string;
  border: string;
  text: string;
  showIcon?: boolean;
}) {
  return (
    <section
      className={`rounded-xl border border-[color:var(--color-border-warm)] border-l-4 p-5 ${bg} ${border} ${MODE_CLASSES.surfaceShadow}`}
    >
      <p className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] ${text}`}>
        {showIcon && <SparkleIcon className="size-3.5" />}
        {label}
      </p>
      <div className="mt-2 text-sm leading-6 text-[color:var(--color-ink-soft)]">{children}</div>
    </section>
  );
}

export function OfficialSourceCard({ children }: { children: ReactNode }) {
  return (
    <SourceCard
      label="Official / simulated record"
      bg="bg-[color:var(--color-paper-raised)]"
      border="border-l-[color:var(--color-navy)]"
      text="text-[color:var(--color-navy)]"
    >
      {children}
    </SourceCard>
  );
}

export function AIInterpretationCard({ children }: { children: ReactNode }) {
  return (
    <SourceCard
      label="AI interpretation"
      bg="bg-[color:var(--color-accent-blue-soft)]"
      border="border-l-[color:var(--color-accent-blue)]"
      text="text-[color:var(--color-accent-blue)]"
      showIcon
    >
      {children}
    </SourceCard>
  );
}

export function AIRecommendationCard({ children }: { children: ReactNode }) {
  return (
    <SourceCard
      label="AI guidance / recommendation"
      bg="bg-[color:var(--color-ashoka-soft)]"
      border="border-l-[color:var(--color-ashoka)]"
      text="text-[color:var(--color-ashoka)]"
      showIcon
    >
      {children}
    </SourceCard>
  );
}

export function StepIndicator({ steps, active }: { steps: string[]; active: number }) {
  return (
    <ol className="mb-8 flex flex-wrap items-center gap-2 text-xs font-semibold">
      {steps.map((step, index) => {
        const isActive = index === active;
        const isDone = index < active;
        return (
          <li key={step} className="flex items-center gap-2">
            <span
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
                isActive
                  ? "bg-[color:var(--color-navy)] text-white"
                  : isDone
                  ? "bg-[color:var(--color-ashoka-soft)] text-[color:var(--color-ashoka)]"
                  : "border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] text-[color:var(--color-ink-faint)]"
              }`}
            >
              {isDone ? "✓" : index + 1}. {step}
            </span>
            {index < steps.length - 1 && (
              <span className="h-px w-4 bg-[color:var(--color-border-warm)] sm:w-6" aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Deliberately no .surface-shadow here. An empty state is a dashed,
 * low-emphasis placeholder in both Light and Rich — giving it Rich-only
 * elevation would make it compete visually with actual content cards
 * instead of reading as "nothing here yet."
 */
export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-8 text-center">
      <h2 className="font-semibold text-[color:var(--color-ink)]">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[color:var(--color-ink-soft)]">{children}</p>
    </div>
  );
}

/**
 * Deliberately no .surface-shadow here either. An error banner needs
 * to read the same way regardless of mode — elevation is a richness
 * signal, not a clarity signal, and a citizen on Light shouldn't get a
 * visually "lesser" error state than one on Rich.
 */
export function ErrorState({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[color:var(--color-error)]/25 bg-[color:var(--color-error-soft)] p-4 text-sm text-[color:var(--color-error)]"
    >
      {children}
    </div>
  );
}

/**
 * MODE-AWARE, pure CSS, no client-side branching needed (keeps this
 * file safe to import from Server Components, same as before).
 *
 * FIX: previously a single rotating arc. Under the Phase 1 global
 * [data-mode="light"] motion-kill (animation-duration: 0.01ms), this
 * froze mid-rotation — a broken-looking half-drawn circle sitting
 * still, not an intentional "no motion" state. Now split into two
 * layers:
 *   - .spinner-track: a full static ring, always visible, both modes.
 *   - .spinner-arc: the rotating highlight arc, Rich-only — hidden
 *     outright in Light via [data-mode="light"] .spinner-arc { display:
 *     none } (app/globals.css), not just frozen.
 * Light mode now shows a clean static ring; Rich mode shows the
 * familiar spinning-arc loader. Never grey — both layers use
 * currentColor, matching whatever text color this is placed in.
 */
export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle
        className="spinner-track"
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeOpacity="0.25"
      />
      <path
        className="spinner-arc animate-spin"
        style={{ transformOrigin: "12px 12px" }}
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Drop-in replacement for a button's children while an action is in flight — icon swaps to spinner, label swaps to the in-progress phrase, button keeps its fill color. */
export function LoadingButtonLabel({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Spinner className="size-4" />
      {label}
    </span>
  );
}