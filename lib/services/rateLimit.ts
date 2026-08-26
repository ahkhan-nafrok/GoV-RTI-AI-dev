/**
 * IP-based rate limiting for /app/api/guided/*.
 *
 * CHANGED: rate limit is now keyed by `${ip}:${route}` instead of just
 * `${ip}` — previously every Guided endpoint shared one 20-req/60s
 * budget per IP, which meant a citizen editing several questions in
 * Draft & Check (validate-request fires on every debounced edit) could
 * exhaust the ENTIRE journey's budget and start getting 429s on
 * suitability/submit/etc. — endpoints they hadn't even touched yet.
 * Per-route keys isolate each stage's budget from the others.
 *
 * validate-request also gets a higher ceiling (40 vs the 20 default)
 * since it's designed to fire repeatedly during one editing session,
 * not once per journey like the other endpoints.
 *
 * Still in-memory — fine for the judging window on a single server
 * instance. Swap for Upstash Redis before any multi-instance or
 * longer-lived deployment: this Map resets on every cold start /
 * restart and does not work across instances.
 */

const WINDOW_MS = 60_000;

const DEFAULT_MAX_REQUESTS_PER_WINDOW = 20;
const ROUTE_MAX_REQUESTS_PER_WINDOW: Record<string, number> = {
  "validate-request": 40,
  "express-draft-patch": 40,
};

const hits = new Map<string, number[]>();

export function checkRateLimit(
  ip: string,
  route: string,
): { allowed: boolean; remaining: number } {
  const key = `${ip}:${route}`;
  const max = ROUTE_MAX_REQUESTS_PER_WINDOW[route] ?? DEFAULT_MAX_REQUESTS_PER_WINDOW;
  const now = Date.now();
  const windowStart = now - WINDOW_MS;

  const existing = (hits.get(key) ?? []).filter((t) => t > windowStart);
  existing.push(now);
  hits.set(key, existing);

  const allowed = existing.length <= max;
  return { allowed, remaining: Math.max(0, max - existing.length) };
}

export function getClientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

