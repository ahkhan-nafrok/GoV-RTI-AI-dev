/**
 * Drizzle table definitions.
 *
 * This is the ONLY place table shapes are declared. lib/db/index.ts is the
 * only place a query touches the database directly — no SQL in Server
 * Actions or route handlers (tech stack §12).
 */

import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const journeys = sqliteTable("journeys", {
  id: text("id").primaryKey(),
  rawProblem: text("raw_problem").notNull(),
  // JSON-serialized SuitabilityResult — kept as text in SQLite.
  suitabilityJson: text("suitability_json"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const authorityMatches = sqliteTable("authority_matches", {
  id: text("id").primaryKey(),
  journeyId: text("journey_id").references(() => journeys.id), // was .notNull()
  matchResultJson: text("match_result_json").notNull(),
  selectedAuthorityId: text("selected_authority_id"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const generatedRequests = sqliteTable("generated_requests", {
  id: text("id").primaryKey(),
  journeyId: text("journey_id").references(() => journeys.id), // was .notNull()
  requestJson: text("request_json").notNull(),
  validationJson: text("validation_json"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const submissions = sqliteTable("submissions", {
  id: text("id").primaryKey(),
  journeyId: text("journey_id").references(() => journeys.id), // was .notNull()
  authorityId: text("authority_id").notNull(),
  questionsJson: text("questions_json").notNull(),
  registrationNumber: text("registration_number").notNull(),
  simulated: integer("simulated", { mode: "boolean" }).notNull().default(true),
  submittedAt: integer("submitted_at", { mode: "timestamp" }).notNull(),
});

export const statusEvents = sqliteTable("status_events", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id")
    .notNull()
    .references(() => submissions.id),
  officialStatus: text("official_status").notNull(),
  officialStatusRaw: text("official_status_raw").notNull(),
  interpretationJson: text("interpretation_json"),
  occurredAt: integer("occurred_at", { mode: "timestamp" }).notNull(),
});

export const officialResponses = sqliteTable("official_responses", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id")
    .notNull()
    .references(() => submissions.id),
  rawText: text("raw_text").notNull(),
  analysisJson: text("analysis_json"),
  nextActionJson: text("next_action_json"),
  receivedAt: integer("received_at", { mode: "timestamp" }).notNull(),
});
/**
 * Express journeys — deliberately its own table, not reused Guided
 * rows. Express's shape (authority chosen upfront, no candidates, no
 * suitability, citizen-authored questions) doesn't map onto Guided's
 * journey rows without a pile of nullable columns that don't apply.
 * Rule 1 (reuse validateRequest/generateStructured plumbing) is about
 * not duplicating LOGIC — not about reusing tables.
 *
 * stage is server-side truth: 'draft' | 'checked' | 'submitted'.
 * Editing a 'checked' row demotes it back to 'draft' and clears
 * authorityFitJson/overridden — an edited draft must re-earn its
 * check. 'submitted' is terminal and immutable (see expressService.ts).
 */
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