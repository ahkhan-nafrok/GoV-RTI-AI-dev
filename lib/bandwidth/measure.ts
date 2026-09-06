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
 * FIX (real bug, found via live 3G-throttle testing): throughput was
 * previously computed from the Content-Length response header alone,
 * falling back to Number.POSITIVE_INFINITY whenever that header was
 * absent. Content-Length is frequently missing under Next.js
 * dev/Turbopack (chunked responses) and is unreliable in general under
 * gzip. The result was every real signal reporting throughputKbps as
 * effectively infinite, which made voteFromSignal() (stateMachine.ts)
 * structurally incapable of ever voting "light" — Infinity < 500 is
 * always false — regardless of how bad the actual connection was.
 * Confirmed via server logs: RTT readings over 2000ms (correctly
 * reflecting 3G throttle) were still producing null/Infinity
 * throughput and zero mode changes.
 *
 * Now falls back to measuring the real decoded body size via
 * response.clone().arrayBuffer() when Content-Length is absent, and
 * reports throughputKbps as null (not Infinity) when byte count still
 * can't be determined. null is a real, honest "unmeasurable this
 * round" — voteFromSignal() must treat it as no vote, not as infinite
 * bandwidth. See stateMachine.ts's corresponding fix.
 */

import { TIMING, type Signal } from "./types";

let measurementInFlight = false;
let lastMeasurementAt = 0;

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
      // FIX: Content-Length is frequently absent (dev/Turbopack,
      // chunked responses) or unreliable (gzip reports compressed
      // size). Measure the real decoded body size instead of assuming
      // infinite throughput. Clone the response so the caller's own
      // response.json()/text() downstream still works on the original,
      // unconsumed body.
      try {
        const buf = await response.clone().arrayBuffer();
        responseBytes = buf.byteLength;
      } catch {
        // Body unreadable this way (rare — e.g. an opaque/no-cors
        // response) — leave responseBytes at 0, throughput reports
        // null below rather than a fabricated number.
        responseBytes = 0;
      }
    }

    // FIX: null (not Infinity) when we genuinely couldn't determine
    // byte count. Infinity previously made every "can't measure"
    // response look like a maximally fast connection to the state
    // machine — see stateMachine.ts's voteFromSignal() for the other
    // half of this fix.
    const throughputKbps = responseBytes > 0 ? (responseBytes * 8) / (elapsedMs / 1000) / 1000 : null;

    const signal: Signal = {
      throughputKbps,
      rttMs: elapsedMs,
      saveData,
      at: Date.now(),
    };
    lastMeasurementAt = Date.now();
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
 * No-server-call fallback (spec): if nothing has fired a natural
 * measurement in ~30s, fire a small fixed-size probe asset in the
 * background. Needed for pure client-side transitions that never hit
 * the server. Route TIMING.probeAssetUrl to a real small (5-10KB)
 * Cache-Control: no-store endpoint — see app/api/bandwidth-probe.
 *
 * The probe endpoint sets an explicit Content-Length (see
 * app/api/bandwidth-probe/route.ts), so this path was never actually
 * hit by the Content-Length bug above — but it now benefits from the
 * same arrayBuffer() fallback in timedFetch() regardless, in case that
 * ever changes.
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