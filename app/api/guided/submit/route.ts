/**
 * CHANGED: checkRateLimit now scoped to this route ("submit").
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { submitJourney } from "@/lib/services/responseService";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";
import { RequestQuestion } from "@/lib/validation/schema";

const BodySchema = z.object({
  journeyId: z.string().min(1),
  authorityId: z.string().min(1),
  questions: z.array(RequestQuestion).min(1).max(6),
});

export async function POST(req: Request) {
  const { allowed } = checkRateLimit(getClientIp(req.headers), "submit");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    const result = await submitJourney(parsed.data);
    // Explicit, always-on label per the brief's "clearly labelled
    // simulated submission" requirement — never omit this flag.
    return NextResponse.json({ ...result, simulated: true });
  } catch (error) {
    console.error("submit route failed", error);
    return NextResponse.json({ error: "Submission failed. Please try again." }, { status: 502 });
  }
}