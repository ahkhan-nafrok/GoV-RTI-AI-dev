/**
 * POST /api/guided/status
 *
 * CHANGED: checkRateLimit now scoped to this route ("status").
 * CHANGED: now checks submissionExists() before calling recordStatus() —
 * previously a bad/unknown submissionId hit a raw SQLite FK constraint
 * error (foreign_keys = ON) that didn't match the catch block below and
 * fell through as a misleading 502 "couldn't determine this
 * confidently" — wrong error, and it wasted a model call getting there.
 * Now fails fast with a correct 404 before any AI call happens.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { recordStatus } from "@/lib/services/responseService";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";
import { StatusCode } from "@/lib/validation/schema";
import { submissionExists } from "@/lib/services/caseLookupService";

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

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!(await submissionExists(parsed.data.submissionId))) {
    return NextResponse.json(
      { error: "We couldn't find that application. Please try again." },
      { status: 404 },
    );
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