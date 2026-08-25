import { ErrorState } from "@/components/ui";
import { guidedCopy } from "@/lib/content/guided-copy";

/**
 * NOT a React error boundary (this app's async failures are caught in
 * try/catch around fetch calls, not thrown during render — a class-
 * component boundary wouldn't catch those anyway). This is the shared
 * fallback UI for "this stage's async call failed", rendered from
 * JourneyState.stageError.
 *
 * The one rule this exists to enforce: a failure here retries THIS
 * stage only. It never resets the journey or discards rawProblem,
 * selected authority, or edited questions — see architecture doc §7.
 */
export function StageError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mb-5">
      <ErrorState>
        <p>{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-900 hover:bg-rose-100"
        >
          {guidedCopy.shared.retry}
        </button>
      </ErrorState>
    </div>
  );
}