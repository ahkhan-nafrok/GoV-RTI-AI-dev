"use client";

/**
 * lib/text-size/useTextSize.ts
 *
 * Fourth independent axis: data-text-size (sm/md/lg) on <html>.
 * Deliberately NOT part of data-mode (bandwidth), data-theme (color),
 * or data-lang (language) — reading accessibility is its own concern
 * and should scale the whole site's typography, not just the
 * translated hero/query-card subtree.
 */

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "rti-text-size";

export type TextSize = "sm" | "md" | "lg";

const SIZES: TextSize[] = ["sm", "md", "lg"];

export function useTextSize() {
  const [textSize, setTextSizeState] = useState<TextSize>("md");

  useEffect(() => {
    if (typeof document === "undefined") return;
    const current = document.documentElement.getAttribute("data-text-size");
    if (current === "sm" || current === "md" || current === "lg") {
      setTextSizeState(current);
    }
  }, []);

  const setTextSize = useCallback((next: TextSize) => {
    setTextSizeState(next);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-text-size", next);
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // best-effort persistence
    }
  }, []);

  const increase = useCallback(() => {
    setTextSize(SIZES[Math.min(SIZES.indexOf(textSize) + 1, SIZES.length - 1)]);
  }, [textSize, setTextSize]);

  const decrease = useCallback(() => {
    setTextSize(SIZES[Math.max(SIZES.indexOf(textSize) - 1, 0)]);
  }, [textSize, setTextSize]);

  return { textSize, setTextSize, increase, decrease };
}