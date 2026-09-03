/**
 * Drizzle table definitions.
 *
 * FIXED (this revision):
 *  - `citizens` moved ABOVE `submissions` so `submissions.citizenId`
 *    can carry a real `.references(() => citizens.id)` — a plain
 *    `const` can't forward-reference a table declared later in the
 *    same file.
 *  - `citizens` now has a unique index on (personaId, source), closing
 *    the double-click/retry race in citizenService.ts's
 *    findOrCreateCitizen() — that function's try/catch depends on this
 *    constraint actually existing to have anything to catch.
 */

import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";

export const journeys = sqliteTable("journeys", {
  id: text("id").primaryKey(),
  rawProblem: text("raw_problem").notNull(),
  suitabilityJson: text("suitability_json"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const authorityMatches = sqliteTable("authority_matches", {
  id: text("id").primaryKey(),
  journeyId: text("journey_id").references(() => journeys.id),
  matchResultJson: text("match_result_json").notNull(),
  selectedAuthorityId: text("selected_authority_id"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// Unused by Guided since Round 2 (request drafting moved to /file-rti).
// Left in place rather than dropped — deleting a table is a deliberate
// migration, not a side effect of a UI change.
export const generatedRequests = sqliteTable("generated_requests", {
  id: text("id").primaryKey(),
  journeyId: text("journey_id").references(() => journeys.id),
  requestJson: text("request_json").notNull(),
  validationJson: text("validation_json"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

/**
 * The ONLY table that stores citizen identity (name/address).
 * assertNoPii()/redactPii() (lib/db/index.ts) never touch this table —
 * that boundary governs free-text and AI-generated fields only.
 *
 * Unique index on (personaId, source) — this is the DB-level guarantee
 * that makes findOrCreateCitizen()'s race-safety in citizenService.ts
 * actually real, not just a hopeful select-then-insert.
 */
export const citizens = sqliteTable(
  "citizens",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    address: text("address").notNull(),
    source: text("source").notNull(), // "demo" | "digilocker"
    personaId: text("persona_id").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => ({
    personaSourceUnique: uniqueIndex("citizens_persona_source_idx").on(
      table.personaId,
      table.source,
    ),
  }),
);

export const submissions = sqliteTable("submissions", {
  id: text("id").primaryKey(),
  journeyId: text("journey_id").references(() => journeys.id),
  // Nullable — a submission is only ever linked to a citizen at the
  // moment of actual filing in /file-rti, never before. Now a real FK
  // (was a bare text column) since citizens is declared above this.
  citizenId: text("citizen_id").references(() => citizens.id),
  authorityId: text("authority_id").notNull(),
  questionsJson: text("questions_json").notNull(),
  registrationNumber: text("registration_number").notNull(),
  simulated: integer("simulated", { mode: "boolean" }).notNull().default(true),
  submittedAt: integer("submitted_at", { mode: "timestamp" }).notNull(),
});

export const statusEvents = sqliteTable("status_events", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id").notNull().references(() => submissions.id),
  officialStatus: text("official_status").notNull(),
  officialStatusRaw: text("official_status_raw").notNull(),
  interpretationJson: text("interpretation_json"),
  occurredAt: integer("occurred_at", { mode: "timestamp" }).notNull(),
});

export const officialResponses = sqliteTable("official_responses", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id").notNull().references(() => submissions.id),
  rawText: text("raw_text").notNull(),
  analysisJson: text("analysis_json"),
  nextActionJson: text("next_action_json"),
  receivedAt: integer("received_at", { mode: "timestamp" }).notNull(),
});

export const expressJourneys = sqliteTable("express_journeys", {
  id: text("id").primaryKey(),
  authorityId: text("authority_id").notNull(),
  questionsJson: text("questions_json").notNull(),
  stage: text("stage").notNull().default("draft"),
  authorityFitJson: text("authority_fit_json"),
  overridden: integer("overridden", { mode: "boolean" }).notNull().default(false),
  registrationNumber: text("registration_number"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  submittedAt: integer("submitted_at", { mode: "timestamp" }),
});