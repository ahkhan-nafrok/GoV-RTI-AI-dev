/**
 * GET /api/bandwidth-probe
 *
 * FIX (real bug, found via production telemetry): the original 8KB
 * size was too small to ever demonstrate "rich"-level throughput on
 * this deployment. throughputKbps = bytes*8/elapsedSeconds/1000 means
 * an 8KB payload requires elapsed < ~44ms to compute above the 1500
 * Kbps rich threshold — a bar no real HTTP round trip to a
 * serverless/edge function realistically clears (TLS, DNS, server
 * dispatch alone routinely cost 50-250ms). Confirmed directly: production
 * logs showed RTT as low as 67-97ms (genuinely fast) still only
 * computing 823-974 Kbps, never crossing 1500 — proving the ceiling
 * was structural, not a vote-logic or infra bug. 128KB shifts the
 * balance so actual transfer bandwidth dominates the timing instead
 * of fixed round-trip overhead, letting a real fast connection
 * register correctly while a genuinely slow one still reads slow.
 *
 * Trade-off, stated plainly: this raises the one-time cost of a
 * recovery probe from 8KB to 128KB, fired at most once per ~30s of
 * idle time while already in Light mode. Given the probe only runs
 * when the citizen is suspected of being on a slow connection, this
 * is a real cost worth knowing about — but at a 30s-idle cadence it
 * remains a small, occasional background request, not a per-click cost.
 */

import { NextResponse } from "next/server";

export const runtime = "edge";

const PROBE_BYTES = 128 * 1024; // 128KB — was 8KB, see header for why
const PADDING = "0".repeat(PROBE_BYTES);

export async function GET() {
  return new NextResponse(PADDING, {
    status: 200,
    headers: {
      "Content-Type": "text/plain",
      "Cache-Control": "no-store",
      "Content-Length": String(PROBE_BYTES),
    },
  });
}