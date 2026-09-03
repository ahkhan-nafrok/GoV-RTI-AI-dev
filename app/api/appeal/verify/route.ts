/**
 * POST /api/appeal/verify
 *
 * Server-side check for the First Appeal gate. citizenId comes from the
 * verified session cookie, never the request body — a client can't
 * spoof whose filing they're claiming.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { findFilingByRegNo } from "@/lib/services/appealLookupService";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

const BodySchema = z.object({
  registrationNumber: z.string().min(1).max(100),
});

export async function POST(request: Request) {
  const { allowed } = checkRateLimit(getClientIp(request.headers), "appeal-verify");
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

  const filing = await findFilingByRegNo({
    registrationNumber: parsed.data.registrationNumber,
    citizenId: session.citizenId,
  });

  if (!filing) {
    return NextResponse.json(
      { error: "We couldn't find an RTI application with that registration number under your signed-in account." },
      { status: 404 },
    );
  }

  return NextResponse.json({ filing });
}