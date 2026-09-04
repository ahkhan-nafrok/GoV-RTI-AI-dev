import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";
import { recordExpressOverride, ExpressNotFoundError, ExpressLockedError } from "@/lib/services/expressService";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { allowed } = checkRateLimit(getClientIp(req.headers), "express-check-override");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
  }

  const { id } = await params;
  try {
    const draft = await recordExpressOverride(id);
    return NextResponse.json({ draft });
  } catch (error) {
    if (error instanceof ExpressNotFoundError) return NextResponse.json({ error: error.message }, { status: 404 });
    if (error instanceof ExpressLockedError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error(error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}