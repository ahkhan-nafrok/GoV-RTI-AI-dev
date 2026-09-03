/**
 * App-wide login session, shared by Guided, Express, and Official.
 *
 * Uses `jose`, not `jsonwebtoken` — jose runs on both Node and Edge
 * runtimes; jsonwebtoken does not. This app already got bitten once by
 * a runtime/routing mismatch (see lib/ai/client.ts's header comment on
 * the Azure 502 root cause) — don't repeat that pattern here.
 *
 * The cookie is the only place citizen identity lives client-side.
 * Nothing else in the app (journeys, expressJourneys) ever carries
 * name/address — see lib/db/schema.ts's citizens table.
 */

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const COOKIE_NAME = "rti_session";
const MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours — a demo/judging session, not a long-lived login

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET must be set in .env.local (any random 32+ char string).");
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = {
  citizenId: string;
  name: string;
  source: "demo" | "digilocker";
};

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecret());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: MAX_AGE_SECONDS,
    path: "/",
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as SessionPayload;
  } catch {
    return null; // expired/tampered — treat as logged out, don't throw
  }
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}