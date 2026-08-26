/**
 * POST /api/guided/validate-request
 *
 * CHANGED: body takes requestId instead of journeyId — see
 * requestService.ts BUGFIX #4. Fired once right after generation, then
 * re-fired (debounced client-side, ~600ms) on every citizen edit during
 * draft-and-check. Always send the FULL current question set.
 *
 * CHANGED: checkRateLimit scoped to this route ("validate-request"),
 * which also gives it its own higher ceiling (40/60s) in
 * lib/services/rateLimit.ts.
 *
 * CHANGED (this pass): questions now validated against the canonical
 * RequestQuestion import from lib/validation/schema.ts instead of a
 * locally redefined QuestionSchema — was an identical shape today, but
 * duplicated the definition and could silently drift if RequestQuestion
 * ever gains a field.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { validateJourneyRequest } from "@/lib/services/requestService";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";
import { RequestQuestion } from "@/lib/validation/schema";

const BodySchema = z.object({
  requestId: z.string().min(1),
  authorityId: z.string().min(1),
  questions: z.array(RequestQuestion).min(1).max(6),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const { allowed } = checkRateLimit(ip, "validate-request");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "We couldn't read that edit. Please try again." }, { status: 400 });
  }

  try {
    const validation = await validateJourneyRequest(parsed.data);
    return NextResponse.json({ validation });
  } catch {
    return NextResponse.json(
      { error: "We couldn't check your latest edit. Please try again." },
      { status: 502 },
    );
  }
}