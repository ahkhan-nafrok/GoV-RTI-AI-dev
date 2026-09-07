/**
 * lib/loading/pageTransitionBus.ts
 *
 * PageTransitionOverlay's click-listener only catches <a href>
 * navigations. Pages that run their own async logic before a
 * programmatic router.push() — like Express's multi-step draft flow,
 * which shows its own "Checking…" button state while validating —
 * never fire an <a> click at all, so the overlay never knew to show.
 *
 * This is a plain module-level pub-sub, not React context: any
 * component, anywhere in the tree, can call `startPageTransition()`
 * without needing to be wrapped in a specific provider. Kept
 * deliberately tiny — one function to start, one to subscribe. No new
 * dependency, no state library.
 */

type Listener = () => void;

const listeners = new Set<Listener>();

/** Call this right before a programmatic navigation (router.push, etc.)
 *  whenever you're NOT navigating via a plain <a>/<Link> click — e.g.
 *  after an async validation/check step succeeds. */
export function startPageTransition() {
  listeners.forEach((listener) => listener());
}

/** Used internally by PageTransitionOverlay. Not meant to be called
 *  from page/feature components. */
export function subscribePageTransition(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}