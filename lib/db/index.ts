/**
 * lib/db.ts — single data-access point (tech stack §12).
 *
 * No Server Action or route handler should import better-sqlite3 or
 * drizzle directly. They import { db } from here.
 *
 * This is also the enforcement point for "no real PII persisted"
 * (OPTIMIZATION_AND_SECURITY.md §6, rule 6) — see assertNoPii/redactPii
 * below. It's a real code check, not a comment.
 *
 * assertNoPii throws a named PiiRejectedError so route handlers can
 * catch it specifically and return a clear 400 — instead of falling
 * through to a generic 500/502 that gives the citizen no idea what
 * went wrong.
 *
 * ADDED: redactPii — the counterpart for AI-GENERATED text, not citizen
 * input. assertNoPii rejects citizen input outright (the citizen can
 * rephrase and resubmit); AI output can't be "rephrased" by anyone
 * downstream of the model call, and blaming the citizen for something
 * the model wrote would be wrong. This silently strips matches instead
 * of throwing. Applied in lib/services/responseService.ts, just before
 * any AI-generated interpretation/analysis/next-action is persisted.
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const DATABASE_URL = process.env.DATABASE_URL ?? "file:./local.db";
const filePath = DATABASE_URL.replace(/^file:/, "");

const sqlite = new Database(filePath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });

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