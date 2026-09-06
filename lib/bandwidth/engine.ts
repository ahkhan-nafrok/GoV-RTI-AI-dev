/**
 * lib/bandwidth/engine.ts
 *
 * Simplified public API for the Dual UI/UX engine. Mode is read
 * directly from the browser's connection API and re-applied on every
 * real 'change' event it fires — no probe timer, no timing math, no
 * signal voting, no telemetry POST loop.
 *
 * measureFetch() is kept as a plain fetch passthrough (returns
 * {response} only) purely so the ~20 existing call sites across the
 * app don't need to be found and edited under deadline pressure. It
 * no longer measures anything — every call site can be safely
 * replaced with a plain fetch() later, at no rush.
 */

import { modeFromConnection, onConnectionChange } from "./connectionMode";
import {
  readMode,
  readSource,
  readLocked,
  writeMode,
  writeSource,
  writeLocked,
  onModeStorageChange,
} from "./storage";
import { initialEngineState, type EngineState, type Mode } from "./types";

type Listener = (state: EngineState) => void;

class BandwidthEngine {
  private state: EngineState = initialEngineState;
  private listeners = new Set<Listener>();
  private initialized = false;
  private unsubConnection: (() => void) | null = null;

  init() {
    if (typeof window === "undefined" || this.initialized) return;
    this.initialized = true;

    const locked = readLocked();
    const storedMode = readMode();
    const storedSource = readSource();

    if (locked && storedMode) {
      this.state = { mode: storedMode, source: storedSource ?? "manual", locked: true };
    } else {
      const mode = modeFromConnection();
      this.state = { mode, source: mode === "rich" ? "unmeasured" : "auto", locked: false };
      writeMode(this.state.mode);
      writeSource(this.state.source);
      this.startWatchingConnection();
    }

    onModeStorageChange(() => {
      const nextLocked = readLocked();
      const nextMode = readMode() ?? "rich";
      const nextSource = readSource() ?? "unmeasured";
      this.state = { ...this.state, mode: nextMode, source: nextSource, locked: nextLocked };
      this.notify();
    });
  }

  private startWatchingConnection() {
    this.unsubConnection?.();
    this.unsubConnection = onConnectionChange(() => {
      if (this.state.locked) return;
      const nextMode = modeFromConnection();
      if (nextMode === this.state.mode) return;
      this.state = { ...this.state, mode: nextMode, source: "auto" };
      writeMode(this.state.mode);
      writeSource(this.state.source);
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

  /**
   * Plain fetch passthrough — kept only for call-site compatibility.
   * No longer measures or produces a signal.
   */
  async measureFetch(input: RequestInfo | URL, init?: RequestInit) {
    const response = await fetch(input, init);
    return { response };
  }

  /** Explicit settings-toggle pick. Persists across sessions on this device. */
  setManualMode(mode: Mode) {
    this.state = { mode, source: "manual", locked: true };
    writeMode(mode);
    writeSource("manual");
    writeLocked(true);
    this.unsubConnection?.();
    this.unsubConnection = null;
    this.notify();
  }

  /** Reverts a manual lock back to auto-detection. */
  clearManualLock() {
    const mode = modeFromConnection();
    this.state = { mode, source: mode === "rich" ? "unmeasured" : "auto", locked: false };
    writeMode(mode);
    writeSource(this.state.source);
    writeLocked(false);
    this.startWatchingConnection();
    this.notify();
  }

  private notify() {
    this.listeners.forEach((l) => l(this.state));
  }
}

export const bandwidthEngine = new BandwidthEngine();