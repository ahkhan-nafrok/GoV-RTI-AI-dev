import { guidedCopy } from "@/lib/content/guided-copy";
import { MODE_CLASSES } from "@/components/ui";
export function StuckRecovery({ onRestart }: { onRestart: () => void }) {
  return (
   <div className={`rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 text-center ${MODE_CLASSES.surfaceShadow}`}>
      <p className="text-lg font-semibold text-[color:var(--color-ink)]">{guidedCopy.recovery.heading}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-[color:var(--color-ink-soft)]">{guidedCopy.recovery.body}</p>
      <button
        type="button"
        onClick={onRestart}
        className={`mt-4 rounded-full bg-[color:var(--color-navy)] px-5 py-3 font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] ${MODE_CLASSES.surfaceShadow}`}
      >
        {guidedCopy.recovery.cta}
      </button>
    </div>
  );
}