/**
 * POST /api/guided/authority
 *
 * CHANGED from your existing route: findAuthority() now requires
 * journeyId (to persist the match to authorityMatches — see
 * requestService.ts change #5) and returns matchId, which the client
 * must carry forward into generate-request so the eventual authority
 * selection gets recorded against this specific match row.
 *
 * CHANGED: checkRateLimit now scoped to this route ("authority").
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { findAuthority } from "@/lib/services/requestService";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

const BodySchema = z.object({
  journeyId: z.string().min(1),
  informationNeeds: z.array(z.string().min(1).max(300)).min(1).max(8),
});

export async function POST(req: Request) {
  const { allowed } = checkRateLimit(getClientIp(req.headers), "authority");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    const result = await findAuthority(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    console.error("authority route failed", error);
    return NextResponse.json(
      { error: "We couldn't determine this confidently. Please try again." },
      { status: 502 }
    );
  }
}