/**
 * lib/db.ts — single data-access point (tech stack §12).
 *
 * No Server Action or route handler should import the libsql client or
 * drizzle directly. They import { db } from here.
 *
 * Switched from better-sqlite3 to @libsql/client so the same driver
 * works both locally (file: URL) and against Turso in production
 * (libsql:// URL) — no dual code paths needed.
 *
 * This is also the enforcement point for "no real PII persisted" —
 * see assertNoPii/redactPii below. It's a real code check, not a comment.
 */

import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const DATABASE_URL = process.env.DATABASE_URL ?? "file:./local.db";
const DATABASE_AUTH_TOKEN = process.env.DATABASE_AUTH_TOKEN;

const client = createClient({
  url: DATABASE_URL,
  authToken: DATABASE_AUTH_TOKEN, // undefined is fine for local file: URLs
});

export const db = drizzle(client, { schema });

// ---------------------------------------------------------------------------
// PII guard — deliberately crude on purpose. This is a last-line trip wire,
// not a substitute for using synthetic data in the first place. Extend the
// patterns list if judges/testers start entering real identifiers.
// ---------------------------------------------------------------------------

const PII_PATTERNS: RegExp[] = [
  /\b\d{4}\s?\d{4}\s?\d{4}\b/, // Aadhaar-shaped: 12 digits
  /\b[A-Z]{5}\d{4}[A-Z]\b/, // PAN-shaped
  /\b\d{6}\b.{0,20}\bOTP\b/i, // OTP-adjacent 6-digit sequences
];

export class PiiRejectedError extends Error {
  constructor(
    message = "That description appears to include a personal identifier (like an ID number). Please remove it and describe the situation without it.",
  ) {
    super(message);
    this.name = "PiiRejectedError";
  }
}

/** Citizen-input boundary — rejects outright. */
export function assertNoPii(value: string): void {
  for (const pattern of PII_PATTERNS) {
    if (pattern.test(value)) {
      throw new PiiRejectedError();
    }
  }
}

/** AI-output boundary — redacts silently, never throws. */
export function redactPii(value: string): string {
  return value
    .replace(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, "[REDACTED]")
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, "[REDACTED]")
    .replace(/\b\d{6}\b.{0,20}\bOTP\b/gi, "[REDACTED]");
}