"use client";

/**
 * lib/theme/useTheme.ts
 *
 * Independent of the bandwidth engine (lib/bandwidth/*) on purpose —
 * data-theme is a citizen color preference, data-mode is a bandwidth
 * classification. Different attributes, different owners, never
 * conflated. No auto-detection here: just remember the citizen's last
 * choice, default to "light" on first visit (per product decision —
 * not OS prefers-color-scheme).
 */

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "rti-theme";

export type Theme = "light" | "dark";

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    if (typeof document === "undefined") return;
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "dark" || current === "light") setThemeState(current);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", next);
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // no-op — persistence is best-effort, same policy as lib/bandwidth/storage.ts
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  return { theme, setTheme, toggleTheme };
}