/**
 * POST /api/guided/analyze-response
 *
 * CHANGED: added instanceof checks for PiiRejectedError, AiConfigurationError,
 * and AiServiceError — previously this route had a single blanket catch
 * that 502'd everything, including a PII rejection that deserves a 400
 * with a specific message, and a config error that deserves a 503.
 *
 * CHANGED: checkRateLimit now scoped to this route ("analyze-response").
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { processOfficialResponse } from "@/lib/services/responseService";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";
import { RequestQuestion } from "@/lib/validation/schema";
import { AiServiceError, AiConfigurationError } from "@/lib/ai/client";
import { PiiRejectedError } from "@/lib/db";

const BodySchema = z.object({
  submissionId: z.string().min(1),
  questions: z.array(RequestQuestion).min(1).max(6),
  responseText: z.string().min(1).max(10_000),
});

export async function POST(req: Request) {
  const { allowed } = checkRateLimit(getClientIp(req.headers), "analyze-response");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    const result = await processOfficialResponse(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof PiiRejectedError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof AiConfigurationError) {
      return NextResponse.json({ error: "Guidance isn't available right now. Please try again shortly." }, { status: 503 });
    }
    if (error instanceof AiServiceError) {
      return NextResponse.json(
        { error: "We couldn't determine this confidently. Please try again." },
        { status: 502 },
      );
    }
    console.error("analyze-response route failed", error);
    return NextResponse.json(
      { error: "We couldn't determine this confidently. Please try again." },
      { status: 502 },
    );
  }
}