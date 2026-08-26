import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";
import { submitExpressDraft, ExpressNotFoundError } from "@/lib/services/expressService";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ip = getClientIp(req.headers);
  const { allowed } = checkRateLimit(ip, "express-file");
  if (!allowed) return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });

  const { id } = await params;
  try {
    const draft = await submitExpressDraft(id);
    return NextResponse.json({ draft });
  } catch (error) {
    if (error instanceof ExpressNotFoundError) return NextResponse.json({ error: error.message }, { status: 404 });
    console.error(error);
    return NextResponse.json({ error: "We couldn't file this right now. Please try again." }, { status: 500 });
  }
}