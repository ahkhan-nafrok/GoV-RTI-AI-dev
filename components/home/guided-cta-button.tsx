import Link from "next/link";
import type { ReactNode } from "react";

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/**
 * REDESIGN PASS: bg-[color:var(--color-navy)] hover:bg-[color:var(--color-navy)]/90
 * replaced with the gradient-cta-btn utility class (app/globals.css) —
 * Rich mode now shows a navy-to-violet gradient fill; Light mode
 * resolves to the exact same flat navy / navy-hover pair as before.
 */
export function GuidedCtaButton({
  children,
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href="/submit-request"
      className={`gradient-cta-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-colors ${className}`}
    >
      {children ?? "Start Guided Request"}
      <ArrowIcon className="size-4" />
    </Link>
  );
}