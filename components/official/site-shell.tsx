import type { ReactNode } from "react";

/**
 * Chrome for the "official replica" route group.
 * Visually mirrors rtionline.gov.in's header/nav/footer (maroon top bar,
 * emblem, tab-style nav, dense NIC-style footer). This is NOT meant to be
 * a "distinctive" redesign — fidelity to the real portal's dated,
 * bureaucratic look is the point. Do not modernize this.
 */

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Submit Request", href: "/submit-request" },
  { label: "Submit First Appeal", href: "/submit-first-appeal", active: true },
  { label: "View Status", href: "/view-status" },
  { label: "View History", href: "/view-history" },
  { label: "Login", href: "/login" },
  { label: "User Manual", href: "/user-manual" },
  { label: "Contact Us", href: "/contact-us" },
  { label: "FAQ", href: "/faq" },
];

export function OfficialSiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#e9e9e9] font-[Verdana,Tahoma,sans-serif] text-[13px] text-[#222]">
      {/* Top utility bar */}
      <div className="flex items-center justify-between bg-[#f4f4f4] px-4 py-1 text-[11px] text-[#444]">
        <span>Select Language: <button className="text-[#8b1a1a] underline">English</button> | <button className="text-[#8b1a1a] underline">Hindi</button></span>
        <span className="flex gap-1">
          <button className="rounded border border-[#999] px-1">A+</button>
          <button className="rounded border border-[#999] px-1">A</button>
          <button className="rounded border border-[#999] px-1">A-</button>
        </span>
      </div>

      {/* Header */}
      <header className="flex items-center gap-4 bg-[#8b1a1a] px-6 py-3 text-white">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/70 text-[10px] leading-tight text-white/90">
          भारत<br />सरकार
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-wide">RTI Online</h1>
          <p className="text-[11px] text-white/85">
            Version 2.0 — An Initiative of Department of Personnel &amp; Training, Government of India
          </p>
        </div>
        <div className="ml-auto text-right text-[11px] text-white/80">
          <a href="/public-authorities" className="underline">Public Authorities Available</a>
        </div>
      </header>

      {/* Nav */}
      <nav className="flex flex-wrap gap-x-4 gap-y-1 border-b border-[#c9c9c9] bg-[#f7f7f7] px-6 py-2 text-[12px]">
        {NAV_LINKS.map((l) => (
          <a
            key={l.label}
            href={l.href}
            className={
              l.active
                ? "font-bold text-[#8b1a1a] underline"
                : "text-[#1a4b8b] hover:underline"
            }
          >
            {l.label}
          </a>
        ))}
      </nav>

      {/* Page body */}
      <main className="mx-auto max-w-3xl px-4 py-8">{children}</main>

      {/* Footer */}
      <footer className="mt-12 border-t border-[#c9c9c9] bg-[#f4f4f4] px-6 py-4 text-center text-[11px] text-[#555]">
        <p>
          <a href="/" className="text-[#1a4b8b] underline">Home</a> |{" "}
          <a href="https://india.gov.in" className="text-[#1a4b8b] underline">National Portal of India</a> |{" "}
          <a href="/second-appeal" className="text-[#1a4b8b] underline">Complaint &amp; Second Appeal to CIC</a> |{" "}
          <a href="/faq" className="text-[#1a4b8b] underline">FAQ</a> |{" "}
          <a href="/policies" className="text-[#1a4b8b] underline">Policy</a>
        </p>
        <p className="mt-2">
          Copyright © {new Date().getFullYear()}. All rights reserved. Website designed, developed and hosted by
          National Informatics Centre, New Delhi (replica for demonstration only).
        </p>
      </footer>
    </div>
  );
}
