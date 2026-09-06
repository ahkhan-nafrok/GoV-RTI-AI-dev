/**
 * lib/bandwidth/types.ts
 *
 * Simplified engine types. Signal/Vote/THRESHOLDS/TIMING/promptSuppressed
 * removed — those belonged to the timing-based probe approach, which
 * production testing proved structurally incapable of measuring real
 * connection speed against serverless infrastructure. Mode now comes
 * directly from navigator.connection.effectiveType (see connectionMode.ts).
 */

export type Mode = "light" | "rich";

export type ModeSource =
  | "unmeasured" // fresh session, optimistic Rich default, no signal yet
  | "auto" // set by a real navigator.connection reading
  | "manual" // citizen picked it via a settings toggle
  | "judge"; // ?mode=rich&lock=true

export type EffectiveType = "slow-2g" | "2g" | "3g" | "4g" | "unknown";

export type EngineState = {
  mode: Mode;
  source: ModeSource;
  /** true once manual or judge lock is set — engine stops reacting to connection changes entirely */
  locked: boolean;
};

export const STORAGE_KEYS = {
  mode: "rti-bw-mode",
  source: "rti-bw-source",
  locked: "rti-bw-locked",
} as const;

export const initialEngineState: EngineState = {
  mode: "rich",
  source: "unmeasured",
  locked: false,
};