"use client";

/**
 * components/loading/PageTransitionOverlay.tsx
 *
 * Full-screen blocking overlay shown between internal navigations.
 * Rich-mode only (same pattern as ThemeToggle: check useBandwidthMode,
 * render null in Light — Light already force-disables all CSS
 * animation via globals.css's `[data-mode="light"] * { animation-
 * duration: 0.01ms !important }`, but this returns null outright
 * rather than relying on that, since a static 0%-opacity overlay
 * element sitting in the DOM would still be pointless weight).
 *
 * HOW IT DETECTS NAVIGATION START: a single document-level click
 * listener (capture phase) — not per-Link wiring. Finds the closest
 * <a> ancestor of the click target, and shows the overlay only if:
 *   - it has an href
 *   - it's same-origin (internal)
 *   - it's not a hash-only link or a link to the CURRENT pathname
 *     (re-clicking the active nav item would never fire a pathname
 *     change, which would leave the overlay stuck open forever)
 *   - it's not opening in a new tab (target="_blank", download, or a
 *     modified click: ctrl/cmd/shift/middle-click)
 * This means no page or component needs to change to get this
 * behavior — it works for every existing <Link> automatically.
 *
 * HOW IT CLEARS: usePathname() changing is the signal that the new
 * route has rendered. A minimum-visible-duration (380ms) prevents a
 * flash-of-overlay on fast navigations that would otherwise look like
 * a UI glitch rather than a loading state.
 *
 * FAILSAFE: a hard 8s timeout force-clears the overlay regardless of
 * pathname state. A full-screen BLOCKING overlay that can get stuck
 * open is not an acceptable risk — if something doesn't resolve to a
 * pathname change (external redirect, anchor tag misuse, etc.), the
 * user gets their page back rather than being trapped.
 *
 * LIMITATION (deliberate): only pathname changes clear the overlay,
 * not query-string-only navigations. Pulling in useSearchParams would
 * require wrapping this component in its own <Suspense> boundary in
 * layout.tsx — real added complexity this app doesn't currently need,
 * since every internal link here goes to a distinct path, not the
 * same page with different query params. Revisit if that changes.
 */

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useBandwidthMode } from "@/lib/bandwidth/useBandwidthMode";
import { ChakraLoader } from "./ChakraLoader";
import { subscribePageTransition } from "@/lib/loading/pageTransitionBus";

const MIN_VISIBLE_MS = 380;
const FAILSAFE_MS = 8000;

function isModifiedClick(e: MouseEvent) {
  return e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
}

export function PageTransitionOverlay() {
  const { mode } = useBandwidthMode();
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);

  const startedAtRef = useRef<number | null>(null);
  const minTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const failsafeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearTimers() {
    if (minTimerRef.current) clearTimeout(minTimerRef.current);
    if (failsafeTimerRef.current) clearTimeout(failsafeTimerRef.current);
    minTimerRef.current = null;
    failsafeTimerRef.current = null;
  }

  function startLoading() {
    startedAtRef.current = Date.now();
    setLoading(true);
    clearTimers();
    failsafeTimerRef.current = setTimeout(() => {
      startedAtRef.current = null;
      setLoading(false);
    }, FAILSAFE_MS);
  }

  // Detect navigation start via a single document-level click listener.
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (isModifiedClick(e)) return;

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return; // external link
      if (url.pathname === window.location.pathname) return; // same route / hash-only
      if (anchor.href.includes("#") && url.pathname === window.location.pathname) return;

      startLoading();
    }

    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, []);

  // Manual trigger channel: for flows that don't navigate via a plain
  // <a> click (e.g. Express's "Checking…" async validation step,
  // which calls router.push only after an async check resolves).
  // Same startLoading() path as click detection, so the same
  // minimum-visible-duration and failsafe timeout protections apply.
  useEffect(() => {
    return subscribePageTransition(() => startLoading());
  }, []);

  // Clear once the new route has actually rendered, respecting the
  // minimum-visible-duration so fast navigations don't flicker.
  useEffect(() => {
    if (!loading || startedAtRef.current === null) return;

    const elapsed = Date.now() - startedAtRef.current;
    const remaining = Math.max(MIN_VISIBLE_MS - elapsed, 0);

    minTimerRef.current = setTimeout(() => {
      startedAtRef.current = null;
      setLoading(false);
      clearTimers();
    }, remaining);

    return () => {
      if (minTimerRef.current) clearTimeout(minTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => () => clearTimers(), []);

  if (mode !== "rich" || !loading) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="page-transition-overlay fixed inset-0 z-[9999] grid place-items-center"
    >
      <ChakraLoader />
      <span className="sr-only">Loading page…</span>
    </div>
  );
}