"use client";

import { useBandwidthMode } from "@/lib/bandwidth/useBandwidthMode";
import { UpgradePrompt } from "./UpgradePrompt";

/**
 * components/bandwidth/BandwidthRuntime.tsx
 *
 * NEW FILE — closes a real gap flagged in the audit ("nobody's mounted
 * <UpgradePrompt /> + useBandwidthMode() in AppShell yet") and
 * confirmed by live testing: without SOMETHING calling
 * useBandwidthMode() on every page, engine.init() never runs at all —
 * no probe timer, no storage-sync listener, and (before the
 * useBandwidthMode.ts fix) no DOM sync either.
 *
 * Deliberately mounted in app/layout.tsx, not components/site-shell.tsx's
 * AppShell — app/page.tsx (the home page) renders SiteHeader/main/
 * SiteFooter directly and never wraps itself in AppShell, so AppShell
 * would have missed the one route every visitor hits first. Mounting
 * here, alongside ModeInitScript, guarantees this runs on literally
 * every route, matching ModeInitScript's own reach.
 *
 * Renders nothing itself except <UpgradePrompt />, which is a no-op
 * (returns null) until the engine actually has a good-signal-while-
 * Light vote to show for.
 */
export function BandwidthRuntime() {
  useBandwidthMode();
  return <UpgradePrompt />;
}