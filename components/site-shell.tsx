"use client";
import { useBandwidthMode } from "@/lib/bandwidth/useBandwidthMode";
import { useTheme } from "@/lib/theme/useTheme";
import { useLanguage } from "@/lib/i18n/useLanguage";
import { useTextSize } from "@/lib/text-size/useTextSize";
import { LANGUAGES } from "@/lib/i18n/translations";
import { IconSun, IconMoon } from "@/components/home/icons";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { bandwidthEngine } from "@/lib/bandwidth/engine";
export const primaryLinks = [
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
        const x2 = Number((20 + 16 * Math.sin(angle)).toFixed(4));
        const y2 = Number((20 - 16 * Math.cos(angle)).toFixed(4));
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

function AuthControl() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "loggedOut" | "loggedIn">("loading");
  const [name, setName] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

useEffect(() => {
  let cancelled = false;
  bandwidthEngine
    .measureFetch("/api/auth/me")
    .then(({ response }) => response.json())
    .then((data: { loggedIn: boolean; name?: string }) => {
      if (cancelled) return;
      if (data.loggedIn) {
        setStatus("loggedIn");
        setName(data.name ?? null);
      } else {
        setStatus("loggedOut");
      }
    })
    .catch(() => {
      if (!cancelled) setStatus("loggedOut");
    });
  return () => {
    cancelled = true;
  };
}, []);

async function logout() {
  setLoggingOut(true);
  try {
    await bandwidthEngine.measureFetch("/api/auth/logout", { method: "POST" });
  } finally {
    setStatus("loggedOut");
    setName(null);
    setLoggingOut(false);
    router.refresh();
  }
}

  if (status === "loading") return null;

  if (status === "loggedIn") {
    return (
      <div className="flex items-center gap-2 text-xs font-medium text-[color:var(--color-ink-soft)]">
        {name && <span className="hidden sm:inline">Signed in as {name}</span>}
        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          className="interactive-lift rounded-full border border-[color:var(--color-border-warm)] px-3 py-1.5 font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)] disabled:opacity-60"
        >
          {loggingOut ? "Logging out…" : "Log out"}
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/login"
      className="interactive-lift rounded-full border border-[color:var(--color-border-warm)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
    >
      Login
    </Link>
  );
}
/**
 * Rich-only by design decision — Light (bandwidth) mode never changes
 * appearance based on data-theme (globals.css only defines dark
 * overrides under [data-mode="rich"]), so the toggle is hidden rather
 * than shown inert. .site-header already overrides --color-ink-soft/
 * --color-navy/--color-border-warm to white-on-purple regardless of
 * data-theme, so this button reads correctly inside the header at
 * every theme state without extra styling here.
 */
function ThemeToggle() {
  const { mode } = useBandwidthMode();
  const { theme, toggleTheme } = useTheme();

  if (mode !== "rich") return null;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className="interactive-lift grid size-8 shrink-0 place-items-center rounded-full border border-[color:var(--color-border-warm)] text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
    >
      {theme === "dark" ? <IconSun className="size-4" /> : <IconMoon className="size-4" />}
    </button>
  );
}

/**
 * NEW — global utility bar: text size (A- A A+) and language switcher
 * (English / हिन्दी / ಕನ್ನಡ). Deliberately NOT gated by bandwidth mode
 * (unlike ThemeToggle) — text size and language are accessibility/
 * reach features, not visual richness, so they must behave and render
 * identically in Rich and Light. Mounted once in app/layout.tsx, above
 * every page's own <SiteHeader />, rather than inside SiteHeader
 * itself — pages in this app render SiteHeader individually rather
 * than through a shared AppShell, so layout.tsx is the one place that
 * reaches every page without touching each page file.
 */
export function TopUtilityBar() {
  const { textSize, setTextSize } = useTextSize();
  const { lang, setLang } = useLanguage();

  return (
    <div className="top-utility-bar">
      <div className="flex items-center gap-1.5" role="group" aria-label="Text size">
        <span className="text-[color:var(--color-ink-faint)]">Text size</span>
        <button type="button" onClick={() => setTextSize("lg")} aria-pressed={textSize === "lg"}>
          A+
        </button>
        <button type="button" onClick={() => setTextSize("md")} aria-pressed={textSize === "md"}>
          A
        </button>
        <button type="button" onClick={() => setTextSize("sm")} aria-pressed={textSize === "sm"}>
          A-
        </button>
      </div>
      <div className="h-3 w-px bg-[color:var(--color-border-warm)]" aria-hidden="true" />
      <div className="flex items-center gap-1.5" role="group" aria-label="Language">
        {LANGUAGES.map(({ code, label }) => (
          <button key={code} type="button" onClick={() => setLang(code)} aria-current={lang === code}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="site-header gradient-header relative border-b border-[color:var(--color-border-warm)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-semibold text-[color:var(--color-ink)]">
          <ChakraMark className="size-8 text-[color:var(--color-navy)]" />
          <span>RTI - Jaano</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="order-3 flex w-full flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-[color:var(--color-ink-soft)] lg:order-2 lg:w-auto"
        >
          {primaryLinks.map(([label, href]) => {
            const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`site-nav-link relative py-1 transition-colors hover:text-[color:var(--color-navy)] ${
                  active ? "site-nav-link--active text-[color:var(--color-navy)]" : ""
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

                {/*
          DESKTOP NAVBAR FIX: this group had no explicit flex `order`,
          so it defaulted to 0 — the SAME value as the logo Link above
          it. With three flex children (logo, nav, this group) and
          `justify-between` on the parent, two order-0 items rendering
          before the nav's `lg:order-2` put Login/Express/theme in the
          visual middle of the header instead of anchored to the right
          edge. `lg:order-3` puts this group after the nav at desktop
          width; `lg:ml-auto` consumes all remaining flex space before
          `justify-between` gets a say, so it stays pinned to the true
          right edge even if the nav grows (e.g. a future 6th link).
          Mobile is untouched: no lg: rule applies below that
          breakpoint, so this group keeps its original default
          position and gap-y wrapping exactly as before.
        */}
        <div className="flex items-center gap-3 lg:order-3 lg:ml-auto">
          <ThemeToggle />
          <AuthControl />
          <Link
            href="/express"
            className={`site-header-cta interactive-lift rounded-full border border-[color:var(--color-navy)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-navy)] transition-colors hover:bg-[color:var(--color-navy-soft)] ${
              pathname?.startsWith("/express") ? "bg-[color:var(--color-navy-soft)]" : ""
            }`}
          >
            Express
          </Link>
        </div>
      </div>
      <span aria-hidden="true" className="header-accent-rich tricolor-rule--full absolute inset-x-0 bottom-0" />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="gradient-footer mt-16 text-[#C7D2E3]">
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