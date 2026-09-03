/**
 * POST /api/file-rti/submit
 *
 * The one place a real (simulated) submissions row actually gets
 * created for a filing. Session-checked server-side via getSession() —
 * this route is the actual login gate for /file-rti, not just a UI
 * redirect. citizenId comes from the verified cookie, never from the
 * request body, so a client can't spoof who they're filing as.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { submitFiling, FileRtiNotFoundError } from "@/lib/services/fileRtiService";
import { PiiRejectedError } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

const BodySchema = z.object({
  journeyId: z.string().min(1),
  applicationText: z.string().min(1).max(3000),
});

export async function POST(request: Request) {
  const { allowed } = checkRateLimit(getClientIp(request.headers), "file-rti-submit");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in before filing." }, { status: 401 });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const filing = await submitFiling({
      journeyId: parsed.data.journeyId,
      citizenId: session.citizenId,
      applicationText: parsed.data.applicationText,
    });
    return NextResponse.json({ ...filing, simulated: true });
  } catch (error) {
    if (error instanceof FileRtiNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof PiiRejectedError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("file-rti submit failed", error);
    return NextResponse.json({ error: "We couldn't file this right now. Please try again." }, { status: 502 });
  }
}