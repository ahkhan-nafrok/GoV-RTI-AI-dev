import Link from "next/link";
import type { ReactNode } from "react";

/** BADGE REMOVED — see components/site-shell.tsx's SiteHeader for the same change and rationale: Express is a primary flow, not a beta experiment. */
export function ExpressCtaButton({
  children,
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href="/express"
      className={`inline-flex items-center gap-2 rounded-full border border-[color:var(--color-navy)] px-6 py-3 text-sm font-semibold text-[color:var(--color-navy)] transition-colors hover:bg-[color:var(--color-navy-soft)] ${className}`}
    >
      {children ?? "Use Express"}
    </Link>
  );
}
