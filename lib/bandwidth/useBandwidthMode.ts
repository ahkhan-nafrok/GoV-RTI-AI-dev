"use client";

/**
 * lib/bandwidth/useBandwidthMode.ts
 *
 * React entry point for the engine. Call this once near the root
 * (mounted app-wide via components/bandwidth/BandwidthRuntime.tsx, see
 * that file's header) so init() runs, and anywhere a component needs
 * to read the current mode or react to the upgrade prompt.
 *
 * FIX (real bug, found via live network-throttle testing): previously
 * this hook subscribed to engine state changes and re-rendered the
 * calling component, but NOTHING ever wrote the resolved mode back
 * onto <html data-mode="...">. components/bandwidth/ModeInitScript.tsx
 * sets that attribute exactly once, synchronously before hydration —
 * it never runs again for the rest of the session. Every CSS rule in
 * app/globals.css keys off that one attribute
 * ([data-mode="light"] *, [data-mode="rich"] .surface-shadow, etc.),
 * so a downgrade that only updated JS state + localStorage was
 * completely invisible until a hard reload re-ran the head script.
 * This effect is the missing link: whenever engine state changes
 * (auto downgrade, upgrade accepted, manual toggle, or another tab's
 * change synced in via the storage event), it re-applies data-mode to
 * the live DOM immediately, no reload required.
 */

import { useEffect, useState, useCallback } from "react";
import { bandwidthEngine } from "./engine";
import type { EngineState } from "./types";

export function useBandwidthMode() {
  const [state, setState] = useState<EngineState>(() => bandwidthEngine.getState());
  const [promptOpen, setPromptOpen] = useState(false);

  useEffect(() => {
    bandwidthEngine.init();
    setState(bandwidthEngine.getState());

    const unsubState = bandwidthEngine.subscribe(setState);
    const unsubPrompt = bandwidthEngine.onUpgradePromptAvailable(() => setPromptOpen(true));

    return () => {
      unsubState();
      unsubPrompt();
    };
  }, []);

  // FIX: keep the live DOM attribute in sync with engine state for the
  // entire session, not just at first paint. Runs on mount (covers the
  // case where init() resolved a different mode than the head script's
  // synchronous read did — shouldn't normally differ, but this makes
  // the DOM authoritative off React state going forward either way)
  // and on every subsequent state.mode change.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-mode", state.mode);
  }, [state.mode]);

  const acceptUpgrade = useCallback(() => {
    bandwidthEngine.acceptUpgrade();
    setPromptOpen(false);
  }, []);

  const declineUpgrade = useCallback(() => {
    bandwidthEngine.declineUpgrade();
    setPromptOpen(false);
  }, []);

  const setManualMode = useCallback((mode: "light" | "rich") => {
    bandwidthEngine.setManualMode(mode);
  }, []);

  const clearManualLock = useCallback(() => {
    bandwidthEngine.clearManualLock();
  }, []);

  return {
    mode: state.mode,
    source: state.source,
    locked: state.locked,
    promptOpen,
    acceptUpgrade,
    declineUpgrade,
    setManualMode,
    clearManualLock,
  };
}