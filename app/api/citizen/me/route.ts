/**
 * GET /api/citizen/me
 *
 * Returns the signed-in citizen's name + address for autofill use
 * (e.g. the First Appeal form's "Prefill with DigiLocker" button).
 * Session already carries `name`, but not `address` — this is the
 * one extra read needed rather than growing the JWT payload for a
 * single-use field.
 */

import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getCitizenById } from "@/lib/services/citizenService";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const citizen = await getCitizenById(session.citizenId);
  if (!citizen) {
    return NextResponse.json({ error: "Citizen record not found." }, { status: 404 });
  }

  return NextResponse.json({ name: citizen.name, address: citizen.address, source: session.source });
}