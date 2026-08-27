import { ErrorState } from "@/components/ui";
import { guidedCopy } from "@/lib/content/guided-copy";

export function StageError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mb-5">
      <ErrorState>
        <p>{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg border border-[color:var(--color-error)]/30 bg-[color:var(--color-paper-raised)] px-4 py-2 text-sm font-semibold text-[color:var(--color-error)] hover:bg-[color:var(--color-error-soft)]"
        >
          {guidedCopy.shared.retry}
        </button>
      </ErrorState>
    </div>
  );
}