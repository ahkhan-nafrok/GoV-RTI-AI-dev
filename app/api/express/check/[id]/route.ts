/**
 * FIX (AUDIT.md §2.4, follow-on): expressService.ts's runExpressCheck()
 * now runs the PII check (previously it ran on every autosave PATCH in
 * updateExpressDraft() — see that file's header for why it moved).
 * That means PiiRejectedError can now be thrown FROM THIS ROUTE, and
 * it needs its own instanceof branch here — same as
 * app/api/express/draft/[id]/route.ts already had — or a PII rejection
 * falls through to the generic 500 below with a useless message
 * instead of the specific, actionable 400 the citizen actually needs.
 */

import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";
import { runExpressCheck, ExpressNotFoundError, ExpressLockedError } from "@/lib/services/expressService";
import { PiiRejectedError } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ip = getClientIp(req.headers);
  const { allowed } = checkRateLimit(ip, "express-check");
  if (!allowed) return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });

  const { id } = await params;
  try {
    const draft = await runExpressCheck(id);
    return NextResponse.json({ draft });
  } catch (error) {
    if (error instanceof ExpressNotFoundError) return NextResponse.json({ error: error.message }, { status: 404 });
    if (error instanceof ExpressLockedError) return NextResponse.json({ error: error.message }, { status: 409 });
    if (error instanceof PiiRejectedError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error(error);
    return NextResponse.json({ error: "We couldn't check this right now. Please try again." }, { status: 500 });
  }
}