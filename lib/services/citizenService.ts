/**
 * The only place citizen identity (name/address) is written or read.
 * assertNoPii()/redactPii() in lib/db/index.ts govern free-text and
 * AI-generated fields only — this table is structured, authenticated
 * identity data and is deliberately exempt from that boundary.
 *
 * One citizen row per persona, reused across sessions — findOrCreate
 * keyed by personaId + source. Uniqueness is enforced at the DB level
 * (citizens_persona_source_idx in schema.ts), not just by the
 * select-then-insert below, so two near-simultaneous logins as the
 * same persona (double-click, retry) can't fork into two citizen ids.
 * On a race, the insert throws a constraint violation and we re-select
 * to pick up whichever row won.
 */

import { nanoid } from "nanoid";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { citizens } from "@/lib/db/schema";
import type { Persona } from "@/lib/auth/personas";

type CitizenRecord = { id: string; name: string; address: string };

async function selectCitizen(
  personaId: string,
  source: "demo" | "digilocker",
): Promise<CitizenRecord | undefined> {
  const [existing] = await db
    .select()
    .from(citizens)
    .where(and(eq(citizens.personaId, personaId), eq(citizens.source, source)))
    .limit(1);
  return existing;
}

export async function findOrCreateCitizen(args: {
  persona: Persona;
  source: "demo" | "digilocker";
}): Promise<CitizenRecord> {
  const existing = await selectCitizen(args.persona.id, args.source);
  if (existing) return existing;

  const id = nanoid();

  try {
    await db.insert(citizens).values({
      id,
      name: args.persona.name,
      address: args.persona.address,
      source: args.source,
      personaId: args.persona.id,
      createdAt: new Date(),
    });
  } catch (err) {
    // Unique constraint on (personaId, source) — another request won
    // the race between our select and our insert. Re-select rather
    // than throw; this is the expected outcome of a race, not an error.
    const lost = await selectCitizen(args.persona.id, args.source);
    if (lost) return lost;
    throw err;
  }

  return { id, name: args.persona.name, address: args.persona.address };
}

export async function getCitizenById(id: string): Promise<CitizenRecord | null> {
  const [row] = await db.select().from(citizens).where(eq(citizens.id, id)).limit(1);
  return row ?? null;
}