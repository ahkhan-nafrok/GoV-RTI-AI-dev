/**
 * POST /api/telemetry
 *
 * Per DUAL_UI_BANDWIDTH_ENGINE.md §3.5 — logs every measurement
 * (throughput, RTT, resulting mode, auto vs manual) so the provisional
 * 500 Kbps / 1.5 Mbps thresholds can be corrected against real
 * demo/production traffic. Deliberately minimal: log-and-store, not a
 * full analytics platform.
 *
 * No PII attached — this route never touches getSession() or any
 * citizen identity. Wiring this to a real table (e.g. a
 * `bandwidthTelemetry` row in lib/db/schema.ts) is a schema change and
 * out of scope here; this stub logs server-side so the signal isn't
 * silently discarded, and can be pointed at a DB write later.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

const BodySchema = z.object({
  throughputKbps: z.number().nullable(),
  rttMs: z.number(),
  saveData: z.boolean(),
  mode: z.enum(["light", "rich"]),
  source: z.enum(["unmeasured", "auto", "manual", "judge"]),
  ts: z.number(),
});

export async function POST(request: Request) {
  const { allowed } = checkRateLimit(getClientIp(request.headers), "bandwidth-telemetry");
  if (!allowed) {
    // Telemetry loss under load is fine — never worth a citizen-facing error.
    return NextResponse.json({ ok: true });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: true });
  }

  console.info("[bandwidth-telemetry]", parsed.data);

  return NextResponse.json({ ok: true });
}
