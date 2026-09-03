/**
 * Mocked DigiLocker consent flow. Real DigiLocker requires registering
 * as an approved API partner and a sandbox-approval cycle that runs
 * days to weeks — not attemptable inside a hackathon build window. This
 * mock replicates the SHAPE of the real flow (a consent screen, a state
 * param round trip, a return with identity data) without claiming to be
 * the real thing anywhere in the UI copy.
 *
 * The `state` param mirrors real OAuth CSRF protection even though this
 * is a mock — it's what actually carries `returnTo` safely through the
 * redirect, and it's a small, honest thing to get right.
 */

import { personas, type Persona } from "./personas";

export type DigiLockerState = {
  returnTo: string;
  nonce: string;
};

export function encodeState(state: DigiLockerState): string {
  return Buffer.from(JSON.stringify(state)).toString("base64url");
}

export function decodeState(raw: string): DigiLockerState | null {
  try {
    return JSON.parse(Buffer.from(raw, "base64url").toString("utf-8"));
  } catch {
    return null;
  }
}

/** The mock "linked accounts" a DigiLocker consent screen would return — same personas Demo Account uses. */
export function getLinkedAccounts(): Persona[] {
  return personas;
}