/**
 * Single source of truth for keeping the on-disk SQLite schema in sync
 * with lib/db/schema.ts, without requiring a full drizzle-kit
 * generate/push cycle for a hackathon-scoped local.db.
 *
 * THIS REVISION: added the `appeals` table bootstrap — see
 * lib/db/schema.ts's header for why it exists (P2 fix: appeal text/
 * BPL/attachment now actually persisted, not just the gate-check step).
 * Brand-new table, so CREATE TABLE IF NOT EXISTS alone is sufficient —
 * no ensureColumn() patch needed, same as `citizens` was when it was
 * first added.
 *
 * STRATEGY (unchanged):
 *  - CREATE TABLE IF NOT EXISTS for every table, written to the FULL
 *    current shape — this is what a brand-new/empty local.db gets.
 *  - ensureColumn() for every column added AFTER a table's original
 *    creation — ALTER TABLE ADD COLUMN, with "duplicate column name"
 *    swallowed as a no-op. This is what an EXISTING local.db (created
 *    before these columns existed) gets patched with.
 *
 * getErrorChainText() walks the full .cause chain (Drizzle wraps the
 * real SQLite error in nested .cause objects) — see the earlier fix
 * for the full story on why the naive top-level-message check failed.
 *
 * Idempotent and safe to call as often as you want.
 */

import { db } from "./index";

/** Concatenates the message from an error and every error in its .cause chain, so a pattern buried several layers deep (e.g. inside DrizzleQueryError -> LibsqlError -> SqliteError) can still be matched against. Caps at 10 hops as a defensive guard against an accidental circular .cause. */
function getErrorChainText(err: unknown): string {
  const parts: string[] = [];
  let current: unknown = err;
  let hops = 0;
  while (current && hops < 10) {
    if (current instanceof Error) {
      parts.push(current.message);
      current = (current as Error & { cause?: unknown }).cause;
    } else if (typeof current === "object" && current !== null && "message" in current) {
      parts.push(String((current as { message: unknown }).message));
      current = (current as { cause?: unknown }).cause;
    } else {
      break;
    }
    hops += 1;
  }
  return parts.join(" | ");
}

async function ensureColumn(table: string, columnDDL: string): Promise<void> {
  try {
    await db.run(`ALTER TABLE ${table} ADD COLUMN ${columnDDL}`);
  } catch (err) {
    const chainText = getErrorChainText(err);
    if (!/duplicate column name/i.test(chainText)) {
      throw err;
    }
  }
}

let ensured = false;

export async function ensureSchema(): Promise<void> {
  if (ensured) return;

  // ---- Base tables (full current shape, for a brand-new database) ----

  await db.run(`CREATE TABLE IF NOT EXISTS journeys (
    id TEXT PRIMARY KEY,
    raw_problem TEXT NOT NULL,
    suitability_json TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS authority_matches (
    id TEXT PRIMARY KEY,
    journey_id TEXT REFERENCES journeys(id),
    match_result_json TEXT NOT NULL,
    selected_authority_id TEXT,
    created_at INTEGER NOT NULL
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS generated_requests (
    id TEXT PRIMARY KEY,
    journey_id TEXT REFERENCES journeys(id),
    request_json TEXT NOT NULL,
    validation_json TEXT,
    created_at INTEGER NOT NULL
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS citizens (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    source TEXT NOT NULL,
    persona_id TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`);
  await db.run(
    `CREATE UNIQUE INDEX IF NOT EXISTS citizens_persona_source_idx ON citizens(persona_id, source)`,
  );

  await db.run(`CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    journey_id TEXT REFERENCES journeys(id),
    citizen_id TEXT REFERENCES citizens(id),
    authority_id TEXT NOT NULL,
    questions_json TEXT NOT NULL,
    registration_number TEXT NOT NULL,
    simulated INTEGER NOT NULL DEFAULT 1,
    submitted_at INTEGER NOT NULL
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS status_events (
    id TEXT PRIMARY KEY,
    submission_id TEXT NOT NULL REFERENCES submissions(id),
    official_status TEXT NOT NULL,
    official_status_raw TEXT NOT NULL,
    interpretation_json TEXT,
    occurred_at INTEGER NOT NULL
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS official_responses (
    id TEXT PRIMARY KEY,
    submission_id TEXT NOT NULL REFERENCES submissions(id),
    raw_text TEXT NOT NULL,
    analysis_json TEXT,
    next_action_json TEXT,
    received_at INTEGER NOT NULL
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS express_journeys (
    id TEXT PRIMARY KEY,
    authority_id TEXT NOT NULL,
    questions_json TEXT NOT NULL,
    stage TEXT NOT NULL DEFAULT 'draft',
    authority_fit_json TEXT,
    overridden INTEGER NOT NULL DEFAULT 0,
    registration_number TEXT,
    citizen_id TEXT REFERENCES citizens(id),
    applicant_name TEXT,
    applicant_address TEXT,
    is_bpl INTEGER NOT NULL DEFAULT 0,
    file_names_json TEXT,
    submission_id TEXT REFERENCES submissions(id),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    submitted_at INTEGER
  )`);

  // FIX (P2 / AUDIT.md): new table — the actual First Appeal record
  // (text, BPL flag, attachment name), previously never persisted at
  // all. See lib/db/schema.ts's header for the full story.
  await db.run(`CREATE TABLE IF NOT EXISTS appeals (
    id TEXT PRIMARY KEY,
    submission_id TEXT NOT NULL REFERENCES submissions(id),
    citizen_id TEXT NOT NULL REFERENCES citizens(id),
    applicant_name TEXT NOT NULL,
    applicant_address TEXT NOT NULL,
    is_bpl INTEGER NOT NULL DEFAULT 0,
    appeal_text TEXT NOT NULL,
    file_name TEXT,
    registration_number TEXT NOT NULL,
    submitted_at INTEGER NOT NULL
  )`);

  // ---- Column patches (for a local.db created before these existed) ----

  await ensureColumn("submissions", "citizen_id TEXT REFERENCES citizens(id)");

  await ensureColumn("express_journeys", "citizen_id TEXT REFERENCES citizens(id)");
  await ensureColumn("express_journeys", "applicant_name TEXT");
  await ensureColumn("express_journeys", "applicant_address TEXT");
  await ensureColumn("express_journeys", "is_bpl INTEGER NOT NULL DEFAULT 0");
  await ensureColumn("express_journeys", "file_names_json TEXT");
  await ensureColumn("express_journeys", "submission_id TEXT REFERENCES submissions(id)");

  ensured = true;
}

/**
 * GRADUATION NOTE: this hand-rolled approach is fine for a hackathon's
 * single local.db, but it doesn't track column TYPE changes, drops,
 * renames, or give you a rollback story. If this project continues
 * past the hackathon, switch to drizzle-kit's generate+migrate
 * workflow and delete this file.
 */