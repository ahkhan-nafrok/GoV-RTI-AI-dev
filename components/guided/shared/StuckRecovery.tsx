import { guidedCopy } from "@/lib/content/guided-copy";

/**
 * Never shown by itself for long — GuidedJourney's safety-net effect
 * auto-dispatches RESTART the moment a stage is detected as
 * unrenderable, so this is what's visible for at most one render cycle
 * before the reset happens. The manual button is a fallback in case
 * that effect is ever delayed (e.g. React batching) or a future change
 * removes the auto-redirect — it should never be the ONLY way out.
 */
export function StuckRecovery({ onRestart }: { onRestart: () => void }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <p className="text-lg font-semibold text-slate-950">{guidedCopy.recovery.heading}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{guidedCopy.recovery.body}</p>
      <button
        type="button"
        onClick={onRestart}
        className="mt-4 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white"
      >
        {guidedCopy.recovery.cta}
      </button>
    </div>
  );
}