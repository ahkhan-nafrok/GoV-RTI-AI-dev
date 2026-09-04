/**
 * Drizzle table definitions.
 *
 * THIS REVISION: added `appeals` — closes the real P2 gap. The
 * appeal-gate rewrite (appealLookupService.ts's findFilingByRegNo /
 * listFilingsForCitizen) made choosing WHICH RTI filing to appeal real
 * and DB-backed, but the appeal itself — the text, BPL flag, attachment
 * name — was still never persisted anywhere; the confirmation page
 * just called Math.random() for a registration number on every mount.
 * `appeals` is where the actual appeal now lives, one row per
 * (submissionId, citizenId) pair — see appealLookupService.ts's
 * submitAppeal().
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

/**
 * FIX (P2 / AUDIT.md): the real record of a First Appeal. One row per
 * (submissionId, citizenId) — see appealLookupService.ts's
 * submitAppeal() for the idempotency/ownership rules enforced on
 * insert. submissionId points at the underlying RTI filing being
 * appealed (must belong to citizenId — checked at write time, not just
 * trusted from the client).
 */
export const appeals = sqliteTable("appeals", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id").notNull().references(() => submissions.id),
  citizenId: text("citizen_id").notNull().references(() => citizens.id),
  applicantName: text("applicant_name").notNull(),
  applicantAddress: text("applicant_address").notNull(),
  isBpl: integer("is_bpl", { mode: "boolean" }).notNull().default(false),
  appealText: text("appeal_text").notNull(),
  fileName: text("file_name"),
  registrationNumber: text("registration_number").notNull(),
  submittedAt: integer("submitted_at", { mode: "timestamp" }).notNull(),
});