/**
 * CHANGED (earlier pass): checkRateLimit now scoped to this route ("submit").
 *
 * FIX (this pass, AUDIT.md §2.2): previously this route only checked
 * SHAPE via Zod (question count, string lengths) — it never re-ran
 * validateRequest() server-side, meaning it trusted whatever
 * `readyToSubmit` state the CLIENT believed it was in. A client that
 * bypassed DraftAndCheckStep's gate (devtools fetch, a future UI bug,
 * or editing state faster than the 600ms debounce) could submit a
 * request that had never actually passed the deterministic or AI
 * quality checks. Now the full hybrid validateRequest() runs again
 * here, and a request that isn't ready is refused with 409 before any
 * submission row is created — same fail-closed discipline the rest of
 * the app already uses, just applied at the one boundary that was
 * missing it.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { submitJourney } from "@/lib/services/responseService";
import { validateRequest } from "@/lib/validation/validateRequest";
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

  // FIX — re-run the full hybrid check server-side. validateRequest()
  // already fails closed internally (an AI error or a deterministic
  // failure both resolve to readyToSubmit: false), so we only need to
  // branch on the final flag here.
  const validation = await validateRequest({
    authorityId: parsed.data.authorityId,
    questions: parsed.data.questions,
  });

  if (!validation.readyToSubmit) {
    return NextResponse.json(
      {
        error:
          "This request hasn't passed validation yet. Please review the flagged questions before submitting.",
        validation,
      },
      { status: 409 },
    );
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