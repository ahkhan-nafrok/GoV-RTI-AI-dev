/**
 * CHANGED: checkRateLimit now scoped to this route ("status").
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { recordStatus } from "@/lib/services/responseService";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";
import { StatusCode } from "@/lib/validation/schema";

const BodySchema = z.object({
  submissionId: z.string().min(1),
  officialStatus: StatusCode,
  officialStatusRaw: z.string().min(1).max(300),
});

export async function POST(req: Request) {
  const { allowed } = checkRateLimit(getClientIp(req.headers), "status");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    const interpretation = await recordStatus(parsed.data);
    return NextResponse.json({
      officialStatus: parsed.data.officialStatus,
      officialStatusRaw: parsed.data.officialStatusRaw,
      interpretation,
    });
  } catch (error) {
    console.error("status route failed", error);
    return NextResponse.json(
      { error: "We couldn't determine this confidently. Please try again." },
      { status: 502 },
    );
  }
}