/**
 * lib/bandwidth/types.ts
 *
 * Shared types for the Dual UI/UX Bandwidth Engine.
 * Spec of record: DUAL_UI_BANDWIDTH_ENGINE.md — this file introduces no
 * new behavior, it's the type surface every other engine module and
 * every consuming component imports.
 */

export type Mode = "light" | "rich";

/** How the current mode came to be set. */
export type ModeSource =
  | "unmeasured" // fresh session, optimistic Rich default, no signal yet
  | "auto" // set by a real measurement (silent downgrade)
  | "manual" // citizen picked it via a settings toggle
  | "judge"; // ?mode=rich&lock=true

/**
 * FIX: throughputKbps is now honestly nullable. It used to fall back to
 * Number.POSITIVE_INFINITY whenever Content-Length was missing (common
 * under Next.js dev/Turbopack, and unreliable under gzip regardless) —
 * which made voteFromSignal() structurally unable to ever vote "light"
 * (Infinity < 500 is always false) or correctly vote "rich" (Infinity
 * combined with a bad RTT still failed the RTT half of that check), so
 * every signal silently voted null forever regardless of real network
 * conditions. null now means "genuinely couldn't measure this round" —
 * voteFromSignal() treats that as no vote, not infinite bandwidth.
 */
export type Signal = {
  throughputKbps: number | null;
  rttMs: number;
  /** true if navigator.connection.saveData was true — hard-forces Light regardless of throughput/RTT */
  saveData: boolean;
  at: number; // Date.now()
};

/** A signal only "votes" for a mode if both metrics land in that mode's zone. Neither vote if split/dead-band. */
export type Vote = "light" | "rich" | null;

export type EngineState = {
  mode: Mode;
  source: ModeSource;
  /** true once manual or judge lock is set — engine stops measuring entirely */
  locked: boolean;
  /**
   * True after a Light->prompt was shown and the citizen declined/ignored it.
   * Per spec: suppress re-prompting until a subsequent RICH->LIGHT downgrade
   * happens first, so a connection hovering near the threshold doesn't spam.
   */
  promptSuppressed: boolean;
};

export const STORAGE_KEYS = {
  mode: "rti-bw-mode",
  source: "rti-bw-source",
  locked: "rti-bw-locked",
  promptSuppressed: "rti-bw-prompt-suppressed",
} as const;

/** Two bands + dead zone, per spec §3.2. No third tier, ever. */
export const THRESHOLDS = {
  throughputKbpsLight: 500, // < 500 Kbps => light zone
  throughputKbpsRich: 1500, // > 1.5 Mbps => rich zone
  rttMsLight: 600, // > 600ms => light zone
  rttMsRich: 300, // < 300ms => rich zone
} as const;

export const TIMING = {
  /** If no natural measurement has happened in this long, fire a background probe. */
  probeIntervalMs: 30_000,
  /** Fixed-size probe payload, cache-busted, no-store. */
  probeAssetUrl: "/api/bandwidth-probe",
} as const;