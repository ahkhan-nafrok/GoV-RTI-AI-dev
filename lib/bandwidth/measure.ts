/**
 * lib/bandwidth/measure.ts
 *
 * Layer 1 — Signal Collection, per DUAL_UI_BANDWIDTH_ENGINE.md §3.1.
 *
 * Primary signal is real network timing around actual fetch() calls,
 * not navigator.connection (unsupported on Safari/iOS, so it can never
 * be the load-bearing signal — used only as a secondary hint here,
 * exactly per spec).
 *
 * FIX (throughput-null bug, earlier pass): throughput was previously
 * computed from the Content-Length response header alone, falling back
 * to Number.POSITIVE_INFINITY whenever that header was absent — broke
 * every downgrade vote. Fixed by falling back to
 * response.clone().arrayBuffer() and reporting null (not Infinity)
 * when byte count still can't be determined.
 *
 * FIX (this pass — real bug, found via live testing): after a correct
 * 3G downgrade, switching back to a fast connection never surfaced the
 * "Better connection detected" upgrade prompt during normal browsing.
 * Root cause: lastMeasurementAt (the staleness clock gating the
 * no-server-call probe fallback) was reset by EVERY measured fetch,
 * including tiny ones like /api/auth/me (~60-80 byte JSON response).
 * A tiny payload transferred in a few ms computes an artificially LOW
 * throughput (e.g. ~80 Kbps) purely because there isn't enough data to
 * overcome fixed round-trip overhead in that window — not because the
 * connection is actually slow. That reading is too small in both
 * throughput and RTT to satisfy either zone's both-conditions rule, so
 * it correctly votes null on its own (harmless) — but it still reset
 * the "a real server call just happened" clock, which meant normal
 * navigation (frequently hitting /api/auth/me on page mount) kept
 * pushing the 30s-idle probe further and further out. The probe is the
 * one measurement reliably sized (8KB, explicit Content-Length) to
 * produce a genuine rich-vote on a fast connection — casual browsing
 * could indefinitely prevent it from ever firing.
 *
 * Fix: only treat a measurement as "informative enough to reset the
 * staleness clock" once its response is at least MIN_RELIABLE_BYTES.
 * Tiny calls still produce real signals — RTT-driven downgrade
 * detection is completely unaffected, since that path never reads
 * lastMeasurementAt — they just stop silently deferring the one
 * measurement capable of triggering recovery.
 */

import { TIMING, type Signal } from "./types";

let measurementInFlight = false;
let lastMeasurementAt = 0;

/**
 * Below this size, a computed throughput figure is dominated by fixed
 * round-trip overhead rather than actual transfer speed and is too
 * unreliable to count as "a real measurement just happened" for probe
 * staleness purposes. 512 bytes comfortably excludes small JSON
 * endpoints like /api/auth/me while including the 8KB probe and most
 * substantive API responses (case-history, case-status, etc.).
 */
const MIN_RELIABLE_BYTES = 512;

function getConnectionHint(): { saveData: boolean; effectiveType: string | null } {
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }) : undefined;
  const conn = nav?.connection;
  return {
    saveData: Boolean(conn?.saveData),
    effectiveType: conn?.effectiveType ?? null,
  };
}

/**
 * Wraps a fetch-like call, timing it and deriving a throughput/RTT
 * signal from the response. Concurrency-guarded: only one measurement
 * in flight at a time — rapid multi-click doesn't queue multiple
 * races, later actions during an in-flight measurement simply don't
 * trigger a new one (they still get their real response, just don't
 * produce a second signal).
 *
 * Guard rule (spec): callers must check source !== 'manual'/'judge'
 * BEFORE calling this — a locked session should show zero measurement
 * activity. This function does not know about lock state itself; see
 * engine.ts's measureFetch(), which is the actual call site consumers
 * should use.
 */
export async function timedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<{ response: Response; signal: Signal | null }> {
  const { saveData, effectiveType } = getConnectionHint();
  void effectiveType; // secondary hint only, never the sole signal per spec — not used in the vote today

  if (measurementInFlight) {
    // Another measurement is already running — just perform the fetch
    // without producing a competing signal.
    const response = await fetch(input, init);
    return { response, signal: null };
  }

  measurementInFlight = true;
  const start = performance.now();
  try {
    const response = await fetch(input, init);
    const end = performance.now();
    const elapsedMs = Math.max(end - start, 1);

    let responseBytes = 0;
    const contentLength = response.headers.get("content-length");
    if (contentLength) {
      responseBytes = Number(contentLength) || 0;
    }

    if (responseBytes === 0) {
      // Content-Length is frequently absent (dev/Turbopack, chunked
      // responses) or unreliable (gzip reports compressed size).
      // Measure the real decoded body size instead of assuming
      // infinite throughput. Clone so the caller's own
      // response.json()/text() downstream still works on the
      // original, unconsumed body.
      try {
        const buf = await response.clone().arrayBuffer();
        responseBytes = buf.byteLength;
      } catch {
        responseBytes = 0;
      }
    }

    const throughputKbps = responseBytes > 0 ? (responseBytes * 8) / (elapsedMs / 1000) / 1000 : null;

    const signal: Signal = {
      throughputKbps,
      rttMs: elapsedMs,
      saveData,
      at: Date.now(),
    };

    // FIX: only reset the probe-staleness clock on a response large
    // enough to be a trustworthy sample. See file header for why tiny
    // responses (e.g. /api/auth/me) would otherwise indefinitely defer
    // the one measurement (the probe) reliably sized to detect
    // recovery to a fast connection.
    if (responseBytes >= MIN_RELIABLE_BYTES) {
      lastMeasurementAt = Date.now();
    }

    return { response, signal };
  } finally {
    measurementInFlight = false;
  }
}

export function timeSinceLastMeasurementMs(): number {
  if (lastMeasurementAt === 0) return Number.POSITIVE_INFINITY;
  return Date.now() - lastMeasurementAt;
}

/**
 * No-server-call fallback (spec): if nothing RELIABLE has happened in
 * ~30s, fire a small fixed-size probe asset in the background. Needed
 * for pure client-side transitions that never hit the server, and now
 * also the backstop for "the user's real traffic was all too small to
 * measure with" — see the MIN_RELIABLE_BYTES fix above.
 */
export async function fireProbeIfStale(): Promise<Signal | null> {
  if (timeSinceLastMeasurementMs() < TIMING.probeIntervalMs) return null;
  if (measurementInFlight) return null;
  try {
    const { signal } = await timedFetch(`${TIMING.probeAssetUrl}?t=${Date.now()}`, {
      cache: "no-store",
    });
    return signal;
  } catch {
    return null;
  }
}