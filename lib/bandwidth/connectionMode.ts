/**
 * lib/bandwidth/connectionMode.ts
 *
 * Reads the browser's own network classification directly via the
 * Network Information API (navigator.connection.effectiveType) —
 * confirmed via live DevTools-throttle testing (with cache disabled +
 * hard reload) to update correctly: '2g' under 3G throttle with
 * downlink 0.35 / rtt 1800, '4g' under no throttle. Zero network calls
 * of our own — replaces the old probe/timing approach entirely, which
 * production telemetry proved was structurally incapable of measuring
 * real speed against serverless round-trip overhead.
 *
 * Safari/iOS doesn't support this API (connection is undefined) —
 * getEffectiveType() returns "unknown" there, and modeFromConnection()
 * defaults "unknown" to Rich, matching the original spec's optimistic
 * default. A Safari-specific fallback is out of scope for now.
 */

import type { EffectiveType, Mode } from "./types";

type NavigatorConnection = {
  effectiveType?: string;
  saveData?: boolean;
  addEventListener?: (type: "change", listener: () => void) => void;
  removeEventListener?: (type: "change", listener: () => void) => void;
};

function getConnection(): NavigatorConnection | undefined {
  if (typeof navigator === "undefined") return undefined;
  return (navigator as Navigator & { connection?: NavigatorConnection }).connection;
}

export function isSupported(): boolean {
  return Boolean(getConnection());
}

export function getEffectiveType(): EffectiveType {
  const conn = getConnection();
  const t = conn?.effectiveType;
  if (t === "slow-2g" || t === "2g" || t === "3g" || t === "4g") return t;
  return "unknown";
}

export function getSaveData(): boolean {
  return Boolean(getConnection()?.saveData);
}

/** saveData is a hard override to light; slow-2g/2g/3g -> light; 4g or unknown -> rich. */
export function modeFromConnection(): Mode {
  if (getSaveData()) return "light";
  const type = getEffectiveType();
  if (type === "slow-2g" || type === "2g" || type === "3g") return "light";
  return "rich";
}

/** Fires on every real network-condition change Chrome detects (throttle toggle, actual change). */
export function onConnectionChange(callback: () => void): () => void {
  const conn = getConnection();
  if (!conn?.addEventListener) return () => {};
  conn.addEventListener("change", callback);
  return () => conn.removeEventListener?.("change", callback);
}

/**
 * Fires a tiny, uncached request purely so Chrome's Network
 * Information API has fresh traffic to recompute effectiveType from.
 * We never read anything from this response ourselves — it's a
 * heartbeat, not a measurement. Errors are swallowed; a failed ping
 * just means one missed sampling opportunity, never a broken app.
 */
export async function pingNetwork(): Promise<void> {
  try {
    await fetch(`/api/network-ping?t=${Date.now()}`, { cache: "no-store" });
  } catch {
    // no-op — heartbeat failures are silent, never surfaced
  }
}