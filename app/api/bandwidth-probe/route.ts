/**
 * GET /api/bandwidth-probe
 *
 * The "no-server-call fallback" from DUAL_UI_BANDWIDTH_ENGINE.md §3.1:
 * a small, fixed-size (~8KB), Cache-Control: no-store asset the engine
 * fires in the background when no natural measurement has happened in
 * ~30s. Needed for pure client-side transitions that never hit the
 * server on their own (e.g. sitting on a client-rendered stage with no
 * fetch calls).
 *
 * Fixed size matters — content-length must be predictable so the
 * client's throughput calculation (bytes / elapsed time) is
 * meaningful. Padding is arbitrary filler, not meant to be read.
 */

import { NextResponse } from "next/server";

const PROBE_BYTES = 8 * 1024; // 8KB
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
