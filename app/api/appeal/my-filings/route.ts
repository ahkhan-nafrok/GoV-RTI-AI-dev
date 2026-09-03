import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { listFilingsForCitizen } from "@/lib/services/appealLookupService";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  const filings = await listFilingsForCitizen(session.citizenId);
  return NextResponse.json({ filings });
}