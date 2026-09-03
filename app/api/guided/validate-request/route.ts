/**
 * POST /api/guided/validate-request
 *
 * REPURPOSED (this revision). Previously called validateJourneyRequest()
 * — removed from requestService.ts in the Round 2 rewrite, which broke
 * this route's build. Now points at fileRtiService.checkApplicationText(),
 * which runs the same underlying AI quality check
 * (lib/ai/requestQualityCheck.ts) against whatever the citizen has
 * typed into /file-rti's own text field.
 *
 * Advisory only — the response is issues to flag, never a gate. There
 * is no readyToSubmit here; /file-rti lets the citizen file regardless
 * of what this call returns, same as the real RTI Online portal never
 * blocks submission on subjective wording.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { checkApplicationText } from "@/lib/services/fileRtiService";
import { AiServiceError, AiConfigurationError } from "@/lib/ai/client";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

const BodySchema = z.object({
  applicationText: z.string().min(1).max(3000),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const { allowed } = checkRateLimit(ip, "validate-request");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "We couldn't read that text. Please try again." }, { status: 400 });
  }

  try {
    const check = await checkApplicationText(parsed.data.applicationText);
    return NextResponse.json({ check });
  } catch (error) {
    if (error instanceof AiConfigurationError) {
      return NextResponse.json({ error: "Guidance isn't available right now. Please try again shortly." }, { status: 503 });
    }
    if (error instanceof AiServiceError) {
      return NextResponse.json({ error: "We couldn't check this right now. Please try again." }, { status: 502 });
    }
    throw error;
  }
}