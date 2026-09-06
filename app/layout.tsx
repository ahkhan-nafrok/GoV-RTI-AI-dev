import type { Metadata } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { ModeInitScript } from "@/components/bandwidth/ModeInitScript";
import { BandwidthRuntime } from "@/components/bandwidth/BandwidthRuntime";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"],
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "RTI Guidance — Central Government",
  description: "An AI-powered citizen guidance layer for the Central Government RTI process.",
};

/**
 * ModeInitScript (components/bandwidth/ModeInitScript.tsx) resolves
 * data-mode on <html> synchronously before first paint via
 * next/script strategy="beforeInteractive" — Next hoists it into
 * <head> regardless of mount position, per
 * CODEBASE_AUDIT_AND_MIGRATION_PLAN.md §7.
 *
 * FIX (real bug, found via live network-throttle testing): that head
 * script only ever runs ONCE, before hydration. Nothing after that
 * kept <html data-mode> in sync with the engine's later decisions
 * (auto downgrade, upgrade accepted, manual toggle) — a mode change
 * mid-session updated JS state + localStorage but never touched the
 * live DOM attribute every CSS rule in globals.css keys off. Mounting
 * <BandwidthRuntime /> here — which calls useBandwidthMode(), the hook
 * that both starts the engine (probe timer, storage-sync listener) and
 * now also re-applies data-mode to <html> on every state change — is
 * what actually makes a downgrade visible without a page reload.
 *
 * Mounted here rather than inside components/site-shell.tsx's AppShell
 * because app/page.tsx (the home page) doesn't route through AppShell
 * at all — this guarantees the runtime starts on every route, matching
 * ModeInitScript's own reach.
 *
 * suppressHydrationWarning on <html> is required: the script mutates
 * the data-mode attribute before React hydrates, which would otherwise
 * trigger a hydration-mismatch warning on an attribute React itself
 * never set. This is the same pattern next-themes and similar
 * "prevent flash of wrong theme" libraries use — safe here because
 * data-mode never affects server-rendered DOM structure or text
 * content, only CSS applied on top of it (per the "one mode-agnostic
 * skeleton" rule in the bandwidth engine spec §3.3).
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <body>
        <ModeInitScript />
        <BandwidthRuntime />
        {children}
      </body>
    </html>
  );
}