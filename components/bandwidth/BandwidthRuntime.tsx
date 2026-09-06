"use client";

import { useBandwidthMode } from "@/lib/bandwidth/useBandwidthMode";

/**
 * components/bandwidth/BandwidthRuntime.tsx
 *
 * Mounted in app/layout.tsx. No more <UpgradePrompt /> — mode now
 * switches directly and immediately on a real connection change, with
 * no confirmation step needed.
 */
export function BandwidthRuntime() {
  useBandwidthMode();
  return null;
}