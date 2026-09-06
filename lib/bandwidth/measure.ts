/**
 * lib/bandwidth/measure.ts
 *
 * Layer 1 — Signal Collection, per DUAL_UI_BANDWIDTH_ENGINE.md §3.1.
 *
 * FIX (throughput-null bug, earlier pass): Infinity fallback removed;
 * null now means genuinely unmeasurable.
 *
 * FIX (probe-staleness bug, earlier pass): MIN_RELIABLE_BYTES gates
 * when the probe-staleness clock resets, so tiny fetches like
 * /api/auth/me can't indefinitely defer the recovery probe.
 *
 * FIX (this pass — real bug, found via production telemetry after the
 * Edge-runtime change): the previous fix only gated the STALENESS
 * CLOCK, not the vote itself. voteFromSignal() was still receiving a
 * computed throughputKbps for tiny responses (e.g. /api/auth/me,
 * ~60-80 bytes). A near-zero byte count divided by even a modest
 * elapsed time (cold-start latency, not real slowness) computes an
 * artificially near-zero throughput — e.g. production logs showed
 * "throughputKbps: 0, rttMs: 739" and "throughputKbps: 1, rttMs: 923"
 * on a fresh, unthrottled session. Both numbers independently satisfy
 * voteFromSignal()'s bothLight check (throughput < 500 AND rtt > 600),
 * so these tiny, overhead-dominated signals were silently downgrading
 * fresh Rich sessions to Light immediately — before the app ever had a
 * chance to show Rich on a genuinely fast connection, and completely
 * independent of any real 3G/throttle testing.
 *
 * Fix: only compute a real throughputKbps for responses at least
 * MIN_RELIABLE_BYTES in size. Below that, throughputKbps is null —
 * exactly like the "couldn't determine byte count" case — so
 * voteFromSignal() correctly treats it as "no vote" rather than a
 * false downgrade. RTT-only detection of a genuinely bad connection
 * still works fine for any substantive request (the 8KB probe,
 * case-history, case-status, etc.) — only tiny, overhead-dominated
 * calls are excluded from voting, which is exactly the class of
 * request too small to say anything meaningful about real throughput.
 */

import { TIMING, type Signal } from "./types";

let measurementInFlight = false;
let lastMeasurementAt = 0;

/**
 * Below this size, a computed throughput figure is dominated by fixed
 * round-trip overhead rather than actual transfer speed. Used to gate
 * BOTH the probe-staleness clock (earlier fix) AND now the
 * throughputKbps computation itself (this fix) — a signal built on an
 * unreliable throughput figure shouldn't be allowed to vote at all,
 * not just be excluded from resetting the staleness clock.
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

export async function timedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<{ response: Response; signal: Signal | null }> {
  const { saveData, effectiveType } = getConnectionHint();
  void effectiveType;

  if (measurementInFlight) {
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
      try {
        const buf = await response.clone().arrayBuffer();
        responseBytes = buf.byteLength;
      } catch {
        responseBytes = 0;
      }
    }

    // FIX: only a response big enough to be a trustworthy sample gets
    // a real throughputKbps. Below MIN_RELIABLE_BYTES, the number is
    // dominated by fixed overhead (cold starts, TLS, routing) rather
    // than actual transfer speed — reporting null here (not a
    // misleadingly low number) is what stops these signals from
    // casting a false "light" vote. See file header for the specific
    // production log lines this was found from.
    const throughputKbps =
      responseBytes >= MIN_RELIABLE_BYTES
        ? (responseBytes * 8) / (elapsedMs / 1000) / 1000
        : null;

    const signal: Signal = {
      throughputKbps,
      rttMs: elapsedMs,
      saveData,
      at: Date.now(),
    };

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