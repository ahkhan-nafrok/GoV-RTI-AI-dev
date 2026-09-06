/**
 * lib/bandwidth/engine.ts
 *
 * Public API for the Dual UI/UX Bandwidth Engine. This is the one
 * module the rest of the app should import from — components never
 * touch stateMachine.ts, measure.ts, or storage.ts directly.
 *
 * Usage:
 *   import { bandwidthEngine } from "@/lib/bandwidth/engine";
 *
 *   // On route actions / form submits / any server call worth timing:
 *   const { response } = await bandwidthEngine.measureFetch("/api/express/draft", { method: "POST" });
 *
 *   // In a React component wanting to react to mode changes:
 *   const unsubscribe = bandwidthEngine.subscribe((state) => { ... });
 *
 * Server-side rendering safety: every method here is a no-op (or
 * returns the safe default) when window is undefined. The engine only
 * ever runs client-side — per spec, the server always renders one
 * mode-agnostic skeleton (see ModeInitScript.tsx for the head script
 * that actually resolves the mode before first paint).
 */

import {
  initialEngineState,
  voteFromSignal,
  decideTransition,
  applyDowngrade,
  applyUpgradeAccepted,
  applyUpgradeDeclined,
  applyManualLock,
} from "./stateMachine";
import { timedFetch, fireProbeIfStale } from "./measure";
import {
  readMode,
  readSource,
  readLocked,
  readPromptSuppressed,
  writeMode,
  writeSource,
  writeLocked,
  writePromptSuppressed,
  onModeStorageChange,
} from "./storage";
import type { EngineState, Mode, Signal } from "./types";

type Listener = (state: EngineState) => void;
type PromptListener = () => void;

class BandwidthEngine {
  private state: EngineState = initialEngineState;
  private listeners = new Set<Listener>();
  private promptListeners = new Set<PromptListener>();
  private initialized = false;
  private probeTimer: ReturnType<typeof setInterval> | null = null;

  /**
   * Called once, client-side, after the app mounts. Hydrates in-memory
   * state from whatever the inline head script (ModeInitScript) already
   * resolved and wrote to localStorage/the DOM, so there's no mismatch
   * between "what's painted" and "what the engine thinks is true".
   */
  init() {
    if (typeof window === "undefined" || this.initialized) return;
    this.initialized = true;

    const locked = readLocked();
    const storedMode = readMode();
    const storedSource = readSource();

    this.state = {
      mode: storedMode ?? "rich",
      source: storedSource ?? "unmeasured",
      locked,
      promptSuppressed: readPromptSuppressed(),
    };

    // Guard rule: a locked session shows zero measurement activity —
    // don't even start the stale-probe interval.
    if (!this.state.locked) {
      this.probeTimer = setInterval(() => {
        void fireProbeIfStale().then((signal) => {
          if (signal) this.ingestSignal(signal);
        });
      }, 5_000); // check every 5s whether we're past the 30s staleness window
    }

    onModeStorageChange(() => {
      const nextLocked = readLocked();
      const nextMode = readMode() ?? "rich";
      const nextSource = readSource() ?? "unmeasured";
      this.state = { ...this.state, mode: nextMode, source: nextSource, locked: nextLocked };
      this.notify();
    });
  }

  getState(): EngineState {
    return this.state;
  }

  getMode(): Mode {
    return this.state.mode;
  }

  isLocked(): boolean {
    return this.state.locked;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Fired when the engine wants to show the "Better connection detected" upgrade prompt. UI layer owns the actual dialog. */
  onUpgradePromptAvailable(listener: PromptListener): () => void {
    this.promptListeners.add(listener);
    return () => this.promptListeners.delete(listener);
  }

  /**
   * The main instrumentation point. Wrap any route action / form
   * submit / server call worth timing in this instead of calling
   * fetch() directly. Per the guard rule, this checks lock status
   * BEFORE the measurement timer starts, not just before applying a
   * result — a locked session performs the fetch normally but never
   * measures it.
   */
  async measureFetch(input: RequestInfo | URL, init?: RequestInit) {
    if (this.state.locked) {
      const response = await fetch(input, init);
      return { response, signal: null as Signal | null };
    }
    const result = await timedFetch(input, init);
    if (result.signal) this.ingestSignal(result.signal);
    return result;
  }

  private ingestSignal(signal: Signal) {
    if (this.state.locked) return; // guard rule, defense in depth

    void this.sendTelemetry(signal);

    const vote = voteFromSignal(signal);
    const transition = decideTransition(this.state, vote);

    switch (transition.kind) {
      case "downgrade":
        this.state = applyDowngrade(this.state);
        writeMode(this.state.mode);
        writeSource(this.state.source);
        writePromptSuppressed(this.state.promptSuppressed);
        this.notify();
        break;
      case "show-upgrade-prompt":
        this.promptListeners.forEach((l) => l());
        break;
      case "none":
      case "noop-locked":
        break;
    }
  }

  /** Citizen tapped "Switch" on the upgrade prompt. */
  acceptUpgrade() {
    this.state = applyUpgradeAccepted(this.state);
    this.persistLock();
    this.notify();
  }

  /** Citizen tapped "Stay Light" or dismissed the prompt. */
  declineUpgrade() {
    this.state = applyUpgradeDeclined(this.state);
    writePromptSuppressed(this.state.promptSuppressed);
    this.notify();
  }

  /** Explicit settings-toggle pick. Persists across sessions on this device. */
  setManualMode(mode: Mode) {
    this.state = applyManualLock(this.state, mode, "manual");
    this.persistLock();
    if (this.probeTimer) {
      clearInterval(this.probeTimer);
      this.probeTimer = null;
    }
    this.notify();
  }

  /** Reverts a manual lock back to auto-detection. Not part of the locked spec's happy path, but needed for a settings UI to be usable — re-arms measurement from a fresh UNMEASURED-equivalent state. */
  clearManualLock() {
    this.state = { mode: "rich", source: "unmeasured", locked: false, promptSuppressed: false };
    writeMode(this.state.mode);
    writeSource(this.state.source);
    writeLocked(false);
    writePromptSuppressed(false);
    if (!this.probeTimer) {
      this.probeTimer = setInterval(() => {
        void fireProbeIfStale().then((signal) => {
          if (signal) this.ingestSignal(signal);
        });
      }, 5_000);
    }
    this.notify();
  }

  private persistLock() {
    writeMode(this.state.mode);
    writeSource(this.state.source);
    writeLocked(this.state.locked);
  }

  private notify() {
    this.listeners.forEach((l) => l(this.state));
  }
private async sendTelemetry(signal: Signal) {
    try {
      await fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          throughputKbps: signal.throughputKbps !== null ? Math.round(signal.throughputKbps) : null,
          rttMs: Math.round(signal.rttMs),
          saveData: signal.saveData,
          mode: this.state.mode,
          source: this.state.source,
          ts: signal.at,
        }),
      });
    } catch {
      // fire-and-forget — telemetry must never block or throw into the caller
    }
  }
}

export const bandwidthEngine = new BandwidthEngine();
