import Script from "next/script";

/**
 * components/bandwidth/ModeInitScript.tsx
 *
 * The inline <head> script from DUAL_UI_BANDWIDTH_ENGINE.md §3.3/§7.
 * Small, framework-free, runs via next/script strategy="beforeInteractive"
 * — Next hoists this into <head> regardless of where it's mounted in
 * the tree, guaranteeing it runs before first paint. This is what
 * delivers "Rich by default for judges" without a flash-of-wrong-mode,
 * and what applies the judge lock (?mode=rich&lock=true) before React
 * ever loads.
 *
 * Deliberately duplicates the storage key names from lib/bandwidth/types.ts
 * (STORAGE_KEYS) rather than importing them — this script must be
 * pure, dependency-free JS that Next can inline as a string. If the
 * keys in types.ts ever change, update the three string literals below
 * to match.
 *
 * CSS fail-safe (spec §3.3): if this script fails to run at all
 * (blocked, JS disabled, error before execution), no data-mode
 * attribute gets set, and app/globals.css's default styling is
 * Light-safe — system fonts, no motion — so the worst case is a
 * functional lightweight page, never a broken "rich" one.
 */
const INLINE_SCRIPT = `
(function () {
  try {
    var KEY_MODE = "rti-bw-mode";
    var KEY_LOCKED = "rti-bw-locked";
    var KEY_SOURCE = "rti-bw-source";

    var params = new URLSearchParams(window.location.search);
    var judgeLock = params.get("mode") === "rich" && params.get("lock") === "true";

    if (judgeLock) {
      window.localStorage.setItem(KEY_MODE, "rich");
      window.localStorage.setItem(KEY_LOCKED, "1");
      window.localStorage.setItem(KEY_SOURCE, "judge");
      document.documentElement.setAttribute("data-mode", "rich");
      return;
    }

    var locked = window.localStorage.getItem(KEY_LOCKED) === "1";
    var storedMode = window.localStorage.getItem(KEY_MODE);

    if (locked && (storedMode === "light" || storedMode === "rich")) {
      document.documentElement.setAttribute("data-mode", storedMode);
      return;
    }

    if (!locked && (storedMode === "light" || storedMode === "rich")) {
      // Auto-detected mode from a prior session (e.g. a silent
      // downgrade) — not locked, but still the last known-good state
      // until a fresh measurement says otherwise.
      document.documentElement.setAttribute("data-mode", storedMode);
      return;
    }

    // UNMEASURED, fresh session: optimistic default is Rich.
    document.documentElement.setAttribute("data-mode", "rich");
  } catch (e) {
    // localStorage unavailable or threw — leave data-mode unset.
    // app/globals.css's no-attribute default is Light-safe.
  }
})();
`;

export function ModeInitScript() {
  return (
    <Script id="bandwidth-mode-init" strategy="beforeInteractive">
      {INLINE_SCRIPT}
    </Script>
  );
}
