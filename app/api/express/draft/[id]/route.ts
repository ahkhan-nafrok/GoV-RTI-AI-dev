import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";
import {
  getExpressDraft,
  updateExpressDraft,
  ExpressNotFoundError,
  ExpressInvalidAuthorityError,
  ExpressLockedError,
} from "@/lib/services/expressService";
import { PiiRejectedError } from "@/lib/db";
import { ExpressQuestion } from "@/lib/validation/schema";
import { z } from "zod";

const BodySchema = z.object({
  authorityId: z.string(), // no .min(1) — "" is a valid mid-draft state
  questions: z.array(ExpressQuestion).max(6),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const draft = await getExpressDraft(id);
    return NextResponse.json({ draft });
  } catch (error) {
    if (error instanceof ExpressNotFoundError) return NextResponse.json({ error: error.message }, { status: 404 });
    console.error(error);
    return NextResponse.json({ error: "Something went wrong loading your draft." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ip = getClientIp(req.headers);
  const { allowed } = checkRateLimit(ip, "express-draft-patch");
  if (!allowed) return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });

  const { id } = await params;

  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const draft = await updateExpressDraft({ id, ...body });
    return NextResponse.json({ draft });
  } catch (error) {
    if (error instanceof ExpressNotFoundError) return NextResponse.json({ error: error.message }, { status: 404 });
    if (error instanceof ExpressInvalidAuthorityError) return NextResponse.json({ error: error.message }, { status: 400 });
    if (error instanceof PiiRejectedError) return NextResponse.json({ error: error.message }, { status: 400 });
    if (error instanceof ExpressLockedError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error(error);
    return NextResponse.json({ error: "Something went wrong saving your draft." }, { status: 500 });
  }
}