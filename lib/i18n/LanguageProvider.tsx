"use client";

/**
 * lib/i18n/LanguageProvider.tsx
 *
 * REPLACES the plain-hook version of useLanguage. The plain-hook
 * version gave every caller (TopUtilityBar, HeroSection,
 * RtiQueryCard) its OWN independent useState — clicking a language
 * button in TopUtilityBar updated only TopUtilityBar's own copy, plus
 * the DOM attribute and localStorage, but HeroSection/RtiQueryCard's
 * separate state never heard about it. Content only updated after a
 * manual refresh remounted everything and re-read the DOM attribute
 * fresh. Text size never showed this bug because nothing branches
 * React content on it — it's pure CSS, so independent copies were
 * harmless there. Language actually swaps rendered strings, so it
 * needs one shared value. Context fixes that: one Provider, one
 * state, every consumer re-renders together.
 */

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "./translations";

const STORAGE_KEY = "rti-lang";

type LanguageContextValue = {
  lang: Lang;
  setLang: (next: Lang) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  // Sync from the DOM attribute set by LanguageInitScript on first
  // mount (covers the pre-hydration / first-paint value from
  // localStorage, same as before).
  useEffect(() => {
    if (typeof document === "undefined") return;
    const current = document.documentElement.getAttribute("data-lang");
    if (current === "en" || current === "hi" || current === "kn") {
      setLangState(current);
    }
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-lang", next);
      document.documentElement.setAttribute("lang", next);
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // best-effort persistence, same policy as theme/bandwidth storage
    }
  }, []);

  return <LanguageContext.Provider value={{ lang, setLang }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage() must be called inside <LanguageProvider> — check app/layout.tsx wraps <body> content with it.");
  }
  return ctx;
}