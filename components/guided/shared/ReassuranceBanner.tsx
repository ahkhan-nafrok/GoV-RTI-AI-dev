import { guidedCopy } from "@/lib/content/guided-copy";

export function ReassuranceBanner() {
  return (
    <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[color:var(--color-ashoka)]/20 bg-[color:var(--color-ashoka-soft)] px-4 py-3 text-sm text-[color:var(--color-ink)]">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="mt-0.5 size-4 shrink-0 text-[color:var(--color-ashoka)]" aria-hidden="true">
        <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
      {guidedCopy.shared.reassuranceBanner}
    </div>
  );
}