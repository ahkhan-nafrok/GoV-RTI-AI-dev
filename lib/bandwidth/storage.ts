/**
 * lib/bandwidth/storage.ts
 *
 * Thin localStorage wrapper. Every read/write is try/catch'd —
 * private-browsing contexts and storage-disabled environments can
 * throw, and per spec this is a convenience persistence layer, not a
 * gate that should ever break the app if storage is unavailable
 * (same reasoning already used in guided/types.ts's resume-hint and
 * official/file-rti-guidelines-modal.tsx's sessionStorage use).
 */

import { STORAGE_KEYS, type Mode, type ModeSource } from "./types";

export function readMode(): Mode | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(STORAGE_KEYS.mode);
    return v === "light" || v === "rich" ? v : null;
  } catch {
    return null;
  }
}

export function writeMode(mode: Mode) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.mode, mode);
  } catch {
    // no-op — persistence is best-effort
  }
}

export function readSource(): ModeSource | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(STORAGE_KEYS.source);
    if (v === "unmeasured" || v === "auto" || v === "manual" || v === "judge") return v;
    return null;
  } catch {
    return null;
  }
}

export function writeSource(source: ModeSource) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.source, source);
  } catch {
    // no-op
  }
}

export function readLocked(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.locked) === "1";
  } catch {
    return false;
  }
}

export function writeLocked(locked: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (locked) window.localStorage.setItem(STORAGE_KEYS.locked, "1");
    else window.localStorage.removeItem(STORAGE_KEYS.locked);
  } catch {
    // no-op
  }
}

export function readPromptSuppressed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.promptSuppressed) === "1";
  } catch {
    return false;
  }
}

export function writePromptSuppressed(suppressed: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (suppressed) window.localStorage.setItem(STORAGE_KEYS.promptSuppressed, "1");
    else window.localStorage.removeItem(STORAGE_KEYS.promptSuppressed);
  } catch {
    // no-op
  }
}

/**
 * Multi-tab sync (spec §3.3): a mode change in one tab must be
 * reflected in other open tabs immediately. The native `storage`
 * event only fires in OTHER tabs, never the one that made the write —
 * that's exactly the semantics we want here, since the writing tab
 * already has the correct in-memory state.
 */
export function onModeStorageChange(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  function handler(e: StorageEvent) {
    if (e.key === STORAGE_KEYS.mode || e.key === STORAGE_KEYS.locked || e.key === null) {
      callback();
    }
  }
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}
