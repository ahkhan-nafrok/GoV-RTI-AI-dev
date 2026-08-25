/**
 * POST /api/guided/suitability
 *
 * CHANGED: now catches PiiRejectedError explicitly and returns a 400
 * with the specific, actionable message — previously assertNoPii's
 * plain Error fell through every instanceof check here and hit the
 * final `throw error`, which Next's default handler turns into a
 * contextless 500 that IntakeStep can't parse into its expected
 * {error: string} shape.
 *
 * CHANGED: checkRateLimit now scoped to this route ("suitability")
 * instead of a shared global IP budget — see lib/services/rateLimit.ts.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { startJourney, RtiNotApplicableError } from "@/lib/services/requestService";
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
    const { journeyId, suitability } = await startJourney(parsed.data.rawProblem);
    return NextResponse.json({ journeyId, suitability, rtiApplicable: true });
  } catch (error) {
    if (error instanceof RtiNotApplicableError) {
      // Not a failure — a valid, expected product state (Rule 4). The
      // journey row is already persisted; the client stops advancing
      // and renders the grievance-redirect or not-applicable screen.
      return NextResponse.json({
        journeyId: error.journeyId,
        suitability: error.suitability,
        rtiApplicable: false,
      });
    }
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