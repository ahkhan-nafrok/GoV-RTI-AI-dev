import type { CSSProperties, ReactNode } from "react";

export const MODE_CLASSES = {
  surfaceShadow: "surface-shadow",
  interactiveLift: "interactive-lift",
  modalPop: "modal-pop",
  demoChip: "demo-chip",
} as const;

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

/**
 * REDESIGN PASS: the active-step chip now uses gradient-cta-btn
 * instead of a flat bg-navy fill. This is a shared primitive — both
 * Guided's JourneyProgress and Express's ExpressStageIndicator render
 * through this component, so both pick up the gradient from this one
 * change. Flagged to the user rather than done silently, since it
 * touches a file outside the Guided-only phase this was scoped to.
 * Done/upcoming step chips are unchanged.
 */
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
                  ? "gradient-cta-btn text-white"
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

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-8 text-center">
      <h2 className="font-semibold text-[color:var(--color-ink)]">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[color:var(--color-ink-soft)]">{children}</p>
    </div>
  );
}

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

export function LoadingButtonLabel({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Spinner className="size-4" />
      {label}
    </span>
  );
}