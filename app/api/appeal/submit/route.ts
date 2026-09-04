/**
 * POST /api/appeal/submit
 *
 * FIX (P2 / AUDIT.md): the write side that never existed. Session-gated
 * server-side — citizenId comes from the verified cookie, never the
 * request body. submitAppeal() re-verifies that submissionId actually
 * belongs to this citizen before writing anything.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { submitAppeal, AppealNotFoundError } from "@/lib/services/appealLookupService";
import { assertNoPii, PiiRejectedError } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

const BodySchema = z.object({
  submissionId: z.string().min(1),
  applicantName: z.string().min(1).max(200),
  applicantAddress: z.string().min(1).max(500),
  isBpl: z.boolean(),
  appealText: z.string().min(1).max(3000),
  fileName: z.string().nullable().optional(),
});

export async function POST(request: Request) {
  const { allowed } = checkRateLimit(getClientIp(request.headers), "appeal-submit");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in before filing an appeal." }, { status: 401 });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    assertNoPii(parsed.data.appealText);

    const appeal = await submitAppeal({
      submissionId: parsed.data.submissionId,
      citizenId: session.citizenId,
      applicantName: parsed.data.applicantName,
      applicantAddress: parsed.data.applicantAddress,
      isBpl: parsed.data.isBpl,
      appealText: parsed.data.appealText,
      fileName: parsed.data.fileName ?? null,
    });

    return NextResponse.json({ ...appeal, simulated: true });
  } catch (error) {
    if (error instanceof AppealNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof PiiRejectedError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("appeal submit failed", error);
    return NextResponse.json({ error: "We couldn't file this appeal right now. Please try again." }, { status: 502 });
  }
}