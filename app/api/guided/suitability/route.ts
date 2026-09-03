/**
 * POST /api/guided/suitability
 *
 * FIXED (this revision): passes through the real rtiApplicable value
 * startJourney() now returns, instead of hardcoding `true` on every
 * success response. See lib/services/requestService.ts's header for
 * why that was silently killing the grievance-redirect branch.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { startJourney } from "@/lib/services/requestService";
import { AiServiceError, AiConfigurationError } from "@/lib/ai/client";
import { PiiRejectedError } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

const BodySchema = z.object({
  rawProblem: z.string().min(1).max(2000),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const { allowed } = checkRateLimit(ip, "suitability");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Describe the situation before continuing." }, { status: 400 });
  }

  try {
    const { journeyId, suitability, rtiApplicable } = await startJourney(parsed.data.rawProblem);
    return NextResponse.json({ journeyId, suitability, rtiApplicable });
  } catch (error) {
    if (error instanceof PiiRejectedError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof AiConfigurationError) {
      return NextResponse.json({ error: "Guidance isn't available right now. Please try again shortly." }, { status: 503 });
    }
    if (error instanceof AiServiceError) {
      return NextResponse.json({ error: "We couldn't determine this confidently. Please try again." }, { status: 502 });
    }
    throw error;
  }
}