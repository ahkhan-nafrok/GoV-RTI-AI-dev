import { NextResponse } from "next/server";
import { z } from "zod";
import { getPersonaById } from "@/lib/auth/personas";
import { findOrCreateCitizen } from "@/lib/services/citizenService";
import { createSession } from "@/lib/auth/session";

const BodySchema = z.object({ personaId: z.string().min(1) });

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const persona = getPersonaById(parsed.data.personaId);
  if (!persona) {
    return NextResponse.json({ error: "Unknown linked account." }, { status: 400 });
  }

  const citizen = await findOrCreateCitizen({ persona, source: "digilocker" });
  await createSession({ citizenId: citizen.id, name: citizen.name, source: "digilocker" });

  return NextResponse.json({ ok: true });
}