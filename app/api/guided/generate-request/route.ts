/**
 * POST /api/guided/generate-request
 *
 * CHANGED (this revision): body now requires matchId (from the
 * authority route's response) so the selection can be recorded against
 * the right authorityMatches row. Response now includes requestId,
 * which the client must store and use for all subsequent
 * validate-request calls against this draft — see requestService.ts
 * BUGFIX #4 for why journeyId alone isn't safe to key updates on here.
 *
 * CHANGED: checkRateLimit now scoped to this route ("generate-request").
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { generateJourneyRequest } from "@/lib/services/requestService";
import { AiServiceError, AiConfigurationError } from "@/lib/ai/client";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

const BodySchema = z.object({
  journeyId: z.string().min(1),
  matchId: z.string().min(1),
  rawProblem: z.string().min(1).max(2000),
  informationNeeds: z.array(z.string()).min(0),
  authorityId: z.string().min(1),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const { allowed } = checkRateLimit(ip, "generate-request");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "We couldn't read that request. Please try again." }, { status: 400 });
  }

  try {
    const { requestId, request: generatedRequest } = await generateJourneyRequest(parsed.data);
    return NextResponse.json({ requestId, request: generatedRequest });
  } catch (error) {
    if (error instanceof AiConfigurationError) {
      return NextResponse.json({ error: "Guidance isn't available right now. Please try again shortly." }, { status: 503 });
    }
    if (error instanceof AiServiceError) {
      return NextResponse.json({ error: "We couldn't determine this confidently. Please try again." }, { status: 502 });
    }
    throw error;
  }
}