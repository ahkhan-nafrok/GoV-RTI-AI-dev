/**
 * GET /api/bandwidth-probe
 *
 * FIX (production root cause, confirmed via Vercel logs): this route
 * was running on the default Node serverless runtime, which showed a
 * consistent ~250-270ms floor in production regardless of the
 * client's actual connection speed (cold start + container spin-up +
 * region routing overhead). Since throughput and RTT are both derived
 * from this same round-trip time (see measure.ts), that fixed floor
 * made it structurally impossible for the "rich" vote to ever fire in
 * production (needs rttMs < 300) — 3G throttling worked because
 * Chrome's injected latency dwarfs the floor, but a genuinely fast
 * connection could never recover from Light. Edge runtime executes
 * at Vercel's CDN edge with far lower cold-start overhead, letting a
 * real fast connection actually report a realistic RTT.
 */

export const runtime = "edge";

const PROBE_BYTES = 8 * 1024; // 8KB
const PADDING = "0".repeat(PROBE_BYTES);

export async function GET() {
  return new Response(PADDING, {
    status: 200,
    headers: {
      "Content-Type": "text/plain",
      "Cache-Control": "no-store",
      "Content-Length": String(PROBE_BYTES),
    },
  });
}