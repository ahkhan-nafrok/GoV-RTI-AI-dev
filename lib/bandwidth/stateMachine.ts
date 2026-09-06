/**
 * lib/bandwidth/stateMachine.ts
 *
 * Pure functions only — no I/O, no localStorage, no fetch. Everything
 * here is unit-testable in isolation. Implements DUAL_UI_BANDWIDTH_ENGINE.md
 * §3.2's locked state table exactly:
 *
 *   UNMEASURED          -> render Rich immediately (optimistic default)
 *   RICH -> LIGHT        on 1 bad signal, silent, no prompt
 *   LIGHT -> prompt       on 1 good signal while in Light
 *   prompt: Switch        -> engine stops entirely (same as manual lock)
 *   prompt: Stay/dismiss   -> suppress re-prompt until next downgrade
 *   manual / judge lock    -> engine never measures again
 *
 * Nothing in here decides to default UNMEASURED to Light — that was an
 * explicit, deliberate call (Rich stays the primary experience; Light
 * is reached only through a real measured signal, a manual toggle, or
 * is skipped entirely via the judge lock). Do not change this default
 * without an explicit instruction — see project chat history if this
 * file is ever revisited.
 *
 * FIX (real bug, found via live 3G-throttle testing): voteFromSignal()
 * previously received throughputKbps as Number.POSITIVE_INFINITY
 * whenever measure.ts couldn't determine byte count (missing
 * Content-Length — common under Next.js dev/Turbopack). Infinity broke
 * BOTH halves of the voting logic: "Infinity < 500" is always false
 * (blocking every possible Light vote, no matter how bad real RTT
 * was), and "Infinity > 1500" combined with a bad RTT still failed the
 * Rich vote's RTT check, so the signal voted null either way. Net
 * effect: the engine could never vote "light" under any real-world
 * condition, confirmed by server logs showing RTT > 2000ms producing
 * zero mode changes. throughputKbps is now typed as number | null
 * (types.ts), and null is treated explicitly as "can't vote this
 * round" rather than silently coerced into a number that breaks the
 * comparison logic.
 */

import { THRESHOLDS, type EngineState, type Signal, type Vote } from "./types";

/**
 * A signal only "votes" for a mode if BOTH throughput and RTT land in
 * that mode's zone. Split or dead-band readings vote null — current
 * state holds, no action. saveData is a hard override straight to
 * light, independent of the throughput/RTT bands.
 *
 * If throughputKbps is null (genuinely unmeasurable this round — see
 * measure.ts), this votes null rather than guessing. saveData is
 * checked first specifically because it's a real, independent signal
 * that doesn't require throughput data at all.
 */
export function voteFromSignal(signal: Signal): Vote {
  if (signal.saveData) return "light";
  if (signal.throughputKbps === null) return null;

  const bothLight =
    signal.throughputKbps < THRESHOLDS.throughputKbpsLight && signal.rttMs > THRESHOLDS.rttMsLight;
  const richVote =
    signal.throughputKbps > THRESHOLDS.throughputKbpsRich && signal.rttMs < THRESHOLDS.rttMsRich;

  if (bothLight) return "light";
  if (richVote) return "rich";
  // Any other combination (one metric in a zone, other in dead-band or
  // opposite zone) is a split/dead-band reading — no vote.
  return null;
}

export type Transition =
  | { kind: "none" }
  | { kind: "downgrade" } // RICH -> LIGHT, silent
  | { kind: "show-upgrade-prompt" } // LIGHT -> prompt
  | { kind: "noop-locked" }; // engine shouldn't have been measuring at all

/**
 * Given the current engine state and a new vote, decide what should
 * happen. Does not mutate state — caller applies the transition.
 */
export function decideTransition(state: EngineState, vote: Vote): Transition {
  if (state.locked) return { kind: "noop-locked" };
  if (vote === null) return { kind: "none" };

  if (state.mode === "rich" && vote === "light") {
    return { kind: "downgrade" };
  }

  if (state.mode === "light" && vote === "rich") {
    if (state.promptSuppressed) return { kind: "none" };
    return { kind: "show-upgrade-prompt" };
  }

  return { kind: "none" };
}

/** Applies a downgrade (RICH -> LIGHT). Always silent, always auto-sourced. */
export function applyDowngrade(state: EngineState): EngineState {
  return {
    ...state,
    mode: "light",
    source: "auto",
    // A fresh downgrade re-arms the upgrade prompt per spec: suppression
    // only lasts "until a subsequent RICH->LIGHT downgrade occurs first".
    promptSuppressed: false,
  };
}

/** Citizen tapped "Switch" on the upgrade prompt — full lock, engine stops for the rest of the session. */
export function applyUpgradeAccepted(state: EngineState): EngineState {
  return {
    ...state,
    mode: "rich",
    source: "manual",
    locked: true,
  };
}

/** Citizen tapped "Stay Light" or dismissed the prompt — suppress future prompts until the next downgrade. */
export function applyUpgradeDeclined(state: EngineState): EngineState {
  return {
    ...state,
    promptSuppressed: true,
  };
}

/** Explicit settings-toggle pick, or ?mode=rich&lock=true judge override. Both behave identically: full lock, engine stops. */
export function applyManualLock(state: EngineState, mode: EngineState["mode"], source: "manual" | "judge"): EngineState {
  return {
    ...state,
    mode,
    source,
    locked: true,
    promptSuppressed: false,
  };
}

export const initialEngineState: EngineState = {
  mode: "rich",
  source: "unmeasured",
  locked: false,
  promptSuppressed: false,
};