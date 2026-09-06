"use client";

/**
 * lib/bandwidth/useBandwidthMode.ts
 *
 * React entry point. No more upgrade prompt — mode switches directly
 * and immediately on a real connection change, which is simpler and
 * still correct: there's no "measurement" to second-guess anymore,
 * the browser is telling us the classification directly.
 */

import { useEffect, useState, useCallback } from "react";
import { bandwidthEngine } from "./engine";
import type { EngineState } from "./types";

export function useBandwidthMode() {
  const [state, setState] = useState<EngineState>(() => bandwidthEngine.getState());

  useEffect(() => {
    bandwidthEngine.init();
    setState(bandwidthEngine.getState());
    return bandwidthEngine.subscribe(setState);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-mode", state.mode);
  }, [state.mode]);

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
    setManualMode,
    clearManualLock,
  };
}