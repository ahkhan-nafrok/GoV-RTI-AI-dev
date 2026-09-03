import { NextResponse } from "next/server";
import { z } from "zod";
import { confirmAuthoritySelection } from "@/lib/services/requestService";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

const BodySchema = z.object({
  matchId: z.string().min(1),
  authorityId: z.string().min(1),
});

export async function POST(req: Request) {
  const { allowed } = checkRateLimit(getClientIp(req.headers), "select-authority");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    await confirmAuthoritySelection(parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("select-authority route failed", error);
    return NextResponse.json({ error: "We couldn't save that selection. Please try again." }, { status: 502 });
  }
}