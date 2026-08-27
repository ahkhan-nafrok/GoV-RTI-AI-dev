"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const primaryLinks = [
  ["Home", "/"],
  ["Submit request", "/submit-request"],
  ["First appeal", "/submit-first-appeal"],
  ["View status", "/view-status"],
  ["View history", "/view-history"],
] as const;

const helpLinks = [
  ["User manual", "/user-manual"],
  ["FAQ", "/faq"],
  ["Contact", "/contact-us"],
  ["Payment reconciliation", "/payment-reconciliation"],
] as const;

function ChakraMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="20" cy="20" r="2.2" fill="currentColor" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x2 = 20 + 16 * Math.sin(angle);
        const y2 = 20 - 16 * Math.cos(angle);
        return (
          <line
            key={i}
            x1="20"
            y1="20"
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth="1.1"
          />
        );
      })}
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="border-b border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-semibold text-[color:var(--color-ink)]">
          <ChakraMark className="size-8 text-[color:var(--color-navy)]" />
          <span>
            RTI Guidance{" "}
            <span className="font-normal text-[color:var(--color-ink-faint)]">Central Government</span>
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="order-3 flex w-full gap-x-6 overflow-x-auto whitespace-nowrap text-sm font-medium text-[color:var(--color-ink-soft)] lg:order-2 lg:w-auto"
        >
          {primaryLinks.map(([label, href]) => {
            const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`relative py-1 transition-colors hover:text-[color:var(--color-navy)] ${
                  active ? "text-[color:var(--color-navy)]" : ""
                }`}
              >
                {label}
                {active && (
                  <span className="tricolor-rule absolute -bottom-1 left-0 w-full" />
                )}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/express"
          className="rounded-full border border-[color:var(--color-navy)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-navy)] transition-colors hover:bg-[color:var(--color-navy-soft)]"
        >
          Express <span className="ml-1 text-[10px] text-[color:var(--color-saffron)]">BETA</span>
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-[color:var(--color-navy)] text-[#C7D2E3]">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 text-sm sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 font-semibold text-white">
            <ChakraMark className="size-6 text-white" />
            RTI Guidance
          </p>
          <span className="tricolor-rule mt-3" />
          <p className="mt-3 max-w-sm">
            A citizen guidance layer for Central Government RTI. It is not the official RTI Online portal.
          </p>
        </div>
        <div>
          <p className="font-semibold text-white">Help</p>
          <div className="mt-2 grid gap-2">
            {helpLinks.map(([label, href]) => (
              <Link key={href} href={href} className="transition-colors hover:text-[color:var(--color-saffron-soft)]">
                {label}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <p className="font-semibold text-white">Official service</p>
          <a
            className="mt-2 inline-block text-[color:var(--color-saffron-soft)] underline underline-offset-2"
            href="https://rtionline.gov.in/"
            target="_blank"
            rel="noreferrer"
          >
            RTI Online portal
          </a>
          <br />
          <Link href="/policies" className="mt-2 inline-block transition-colors hover:text-[color:var(--color-saffron-soft)]">
            Policies &amp; disclaimers
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[65vh] max-w-7xl px-5 py-8 sm:px-8">{children}</main>
      <SiteFooter />
    </>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap gap-2 text-sm text-[color:var(--color-ink-faint)]">
      {items.map((item, index) => (
        <span key={item.label} className="flex gap-2">
          {index > 0 && <span>/</span>}
          {item.href ? (
            <Link href={item.href} className="hover:text-[color:var(--color-navy)]">
              {item.label}
            </Link>
          ) : (
            <span>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <section className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
        {eyebrow ?? "RTI Guidance"}
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[color:var(--color-ink)] sm:text-4xl">{title}</h1>
      {children && <div className="mt-4 text-lg leading-8 text-[color:var(--color-ink-soft)]">{children}</div>}
    </section>
  );
}