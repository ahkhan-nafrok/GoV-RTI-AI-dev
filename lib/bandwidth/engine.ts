import { modeFromConnection, onConnectionChange, pingNetwork } from "./connectionMode";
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

const HEARTBEAT_MS = 6_000; // how often we ping to keep effectiveType fresh

type Listener = (state: EngineState) => void;

class BandwidthEngine {
  private state: EngineState = initialEngineState;
  private listeners = new Set<Listener>();
  private initialized = false;
  private unsubConnection: (() => void) | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;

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
      this.startWatching();
    }

    onModeStorageChange(() => {
      const nextLocked = readLocked();
      const nextMode = readMode() ?? "rich";
      const nextSource = readSource() ?? "unmeasured";
      this.state = { ...this.state, mode: nextMode, source: nextSource, locked: nextLocked };
      this.notify();
    });
  }

  private startWatching() {
    this.unsubConnection?.();
    this.unsubConnection = onConnectionChange(() => this.checkAndApply());

    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(() => {
      if (this.state.locked) return;
      void pingNetwork().then(() => this.checkAndApply());
    }, HEARTBEAT_MS);
  }

  private stopWatching() {
    this.unsubConnection?.();
    this.unsubConnection = null;
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private checkAndApply() {
    if (this.state.locked) return;
    const nextMode = modeFromConnection();
    if (nextMode === this.state.mode) return;
    this.state = { ...this.state, mode: nextMode, source: "auto" };
    writeMode(this.state.mode);
    writeSource(this.state.source);
    this.notify();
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

  async measureFetch(input: RequestInfo | URL, init?: RequestInit) {
    const response = await fetch(input, init);
    return { response };
  }

  setManualMode(mode: Mode) {
    this.state = { mode, source: "manual", locked: true };
    writeMode(mode);
    writeSource("manual");
    writeLocked(true);
    this.stopWatching();
    this.notify();
  }

  clearManualLock() {
    const mode = modeFromConnection();
    this.state = { mode, source: mode === "rich" ? "unmeasured" : "auto", locked: false };
    writeMode(mode);
    writeSource(this.state.source);
    writeLocked(false);
    this.startWatching();
    this.notify();
  }

  private notify() {
    this.listeners.forEach((l) => l(this.state));
  }
}

export const bandwidthEngine = new BandwidthEngine();