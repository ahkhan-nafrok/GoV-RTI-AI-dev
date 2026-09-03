/**
 * POST /api/guided/generate-request
 *
 * REPURPOSED (this revision). The function this route used to call —
 * generateJourneyRequest() — was removed from requestService.ts in the
 * Round 2 rewrite (request drafting moved out of Guided entirely), but
 * this route still imported it, which broke the build. Kept the same
 * route path (fewer new endpoints to track) but pointed it at
 * fileRtiService.generateReferenceQuestions() instead.
 *
 * Semantics changed, not just the implementation: this now returns
 * advisory reference questions for /file-rti's form to display
 * alongside the citizen's own free-text box — never written into the
 * text field itself. See fileRtiService.ts's header.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { generateReferenceQuestions, FileRtiNotFoundError } from "@/lib/services/fileRtiService";
import { AiServiceError, AiConfigurationError } from "@/lib/ai/client";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

const BodySchema = z.object({
  journeyId: z.string().min(1),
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
    const referenceQuestions = await generateReferenceQuestions(parsed.data.journeyId);
    return NextResponse.json({ referenceQuestions });
  } catch (error) {
    if (error instanceof FileRtiNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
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