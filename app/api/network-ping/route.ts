/**
 * GET /api/network-ping
 *
 * Not measured by us — purely exists to give the browser's own
 * Network Information API (navigator.connection.effectiveType) fresh,
 * uncached traffic to sample periodically. Chrome only recomputes
 * effectiveType from real observed requests; without this heartbeat,
 * a citizen who never triggers a fresh uncached request (e.g. sitting
 * on one page, or hitting cached routes) would never get an updated
 * reading after a real connection change.
 */

export const runtime = "edge";

export async function GET() {
  return new Response("ok", {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}