/**
 * Drizzle table definitions.
 *
 * THIS REVISION: expressJourneys gains the columns needed to make an
 * Express filing a REAL, appealable filing instead of a parallel demo
 * record that First Appeal can never see:
 *   - citizenId          — set only at finalize time, same discipline
 *                           as submissions.citizenId (never before).
 *   - applicantName /
 *     applicantAddress    — collected in the new Express "file" step,
 *                           independent of the citizens table (same
 *                           pattern as the First Appeal form's own
 *                           name/address fields).
 *   - isBpl               — drives fee/payment skip, same as Official.
 *   - fileNamesJson        — demo-only attachment names, never uploaded.
 *   - submissionId         — set once finalizeExpressFiling() actually
 *                           writes the row into `submissions`. This is
 *                           what makes finalize idempotent AND what
 *                           makes an Express filing show up in
 *                           listFilingsForCitizen() for First Appeal —
 *                           without this, Express filings live only in
 *                           expressJourneys and are permanently
 *                           invisible to the appeal gate.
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

export const generatedRequests = sqliteTable("generated_requests", {
  id: text("id").primaryKey(),
  journeyId: text("journey_id").references(() => journeys.id),
  requestJson: text("request_json").notNull(),
  validationJson: text("validation_json"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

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

/**
 * Express workspace table — draft/check state lives here for as long
 * as the citizen is editing. citizenId/applicantName/applicantAddress/
 * isBpl/fileNamesJson are only ever populated from the file step
 * onward (login-gated). submissionId is set exactly once, by
 * finalizeExpressFiling(), the moment a real `submissions` row is
 * written — see lib/services/expressService.ts.
 */
export const expressJourneys = sqliteTable("express_journeys", {
  id: text("id").primaryKey(),
  authorityId: text("authority_id").notNull(),
  questionsJson: text("questions_json").notNull(),
  stage: text("stage").notNull().default("draft"),
  authorityFitJson: text("authority_fit_json"),
  overridden: integer("overridden", { mode: "boolean" }).notNull().default(false),
  registrationNumber: text("registration_number"),
  citizenId: text("citizen_id").references(() => citizens.id),
  applicantName: text("applicant_name"),
  applicantAddress: text("applicant_address"),
  isBpl: integer("is_bpl", { mode: "boolean" }).notNull().default(false),
  fileNamesJson: text("file_names_json"),
  submissionId: text("submission_id").references(() => submissions.id),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  submittedAt: integer("submitted_at", { mode: "timestamp" }),
});