/**
 * Shared domain schemas.
 *
 * This file is the single source of truth for every shape that crosses
 * an AI boundary, a DB boundary, or an API boundary in the Guided route.
 *
 * Rules this file exists to enforce (see OPTIMIZATION_AND_SECURITY.md §6):
 *  - AI output is untrusted until it passes one of these schemas.
 *  - Every AI-derived field carries a `source` tag distinguishing
 *    official fact from AI interpretation/recommendation (Rule 3).
 *  - Authorities are always referenced by id from the curated dataset —
 *    nothing here allows a free-text authority name to stand in as fact.
 *
 * ---------------------------------------------------------------------
 * BUGFIX (this file): OpenAI's structured-output "strict" JSON Schema
 * mode rejects `minLength` / `maxLength` / `minItems` / `maxItems`.
 * Every schema below that is ever passed to `generateStructured()` /
 * `generateObject()` had these constraints — that caused OpenAI to
 * reject the schema itself (a 400 from the provider) before your
 * prompt was ever evaluated, which is the root cause of the 502s.
 *
 * Fix: AI-facing schemas below use `.describe()` to communicate length/
 * count guidance to the model instead of hard Zod constraints. Hard
 * enforcement of limits still happens — just in the deterministic layer
 * (lib/validation/validateRequest.ts), which is where Rule 6 says it
 * belongs anyway. Schemas that are NEVER passed to generateObject
 * (Authority, Submission, StatusEvent, OfficialResponse,
 * DeterministicCheck, RequestValidation) keep their constraints — they
 * only need to satisfy Zod, not OpenAI's schema parser.
 * ---------------------------------------------------------------------
 */

import { z } from "zod";

// ---------------------------------------------------------------------------
// Provenance — attach to any field an AI produced or touched.
// ---------------------------------------------------------------------------

export const SourceTag = z.enum(["official", "ai_interpretation", "ai_recommendation"]);
export type SourceTag = z.infer<typeof SourceTag>;

// ---------------------------------------------------------------------------
// Call 1 — Suitability + Intent + Information Need
// (AI-facing: no .min()/.max(), use .describe() instead)
// ---------------------------------------------------------------------------

export const SuitabilityVerdict = z.enum([
  "rti_appropriate",
  "not_rti_grievance",
  "not_rti_other",
  "uncertain",
]);
export type SuitabilityVerdict = z.infer<typeof SuitabilityVerdict>;
// Closed enum, built from lib/grievance-channels/channels.ts ids. The
// model selects from this list (Call 1) — it can never invent a
// destination, same guarantee as AuthorityCandidate.authorityId.
export const GrievanceCategory = z.enum([
  "scholarship_delay",
  "passport_delay",
  "pension_grievance",
  "ration_card",
  "municipal_service",
  "police_complaint",
  "consumer_complaint",
  "general_grievance",
]);
export type GrievanceCategory = z.infer<typeof GrievanceCategory>;
export const SuitabilityResult = z.object({
  verdict: SuitabilityVerdict,
  reasoningSummary: z
    .string()
    .describe("1-3 plain-language sentences explaining the verdict. Keep under ~800 characters."),
  informationNeeds: z
    .array(z.string().describe("A single recorded-information need, under ~300 characters."))
    .describe("0 to 8 items. Empty when verdict is not_rti_grievance."),
  // NEW — required-but-nullable, same strict-mode-safe pattern already
  // used by QuestionIssue.suggestion in this file. Populated only when
  // verdict is "not_rti_grievance"; the code-level fallback in
  // lib/services/requestService.ts guarantees it's never left null in
  // that case even if the model omits it.
  grievanceCategory: GrievanceCategory.nullable()
    .describe(
      "Required when verdict is not_rti_grievance — the closest matching category from the fixed list, or general_grievance if nothing else fits. Null for every other verdict."
    ),
});
export type SuitabilityResult = z.infer<typeof SuitabilityResult>;

export const UserIntent = z.object({
  rawProblem: z.string().min(1).max(2000),
  subjectMatter: z.string().min(1).max(200),
  suitability: SuitabilityResult,
});
export type UserIntent = z.infer<typeof UserIntent>;

// ---------------------------------------------------------------------------
// Authorities — curated dataset, never AI-invented (Rule 1).
// NOT passed to generateObject (it's supplied as prompt context, not a
// response schema) — safe to keep Zod constraints here.
// ---------------------------------------------------------------------------

export const Authority = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  ministry: z.string().min(1),
  department: z.string().optional(),
  scope: z.string().min(1), // what this authority is curated to handle
});
export type Authority = z.infer<typeof Authority>;

// AI-facing (Call 2 response shape) — describe(), not min/max.
export const AuthorityCandidate = z.object({
  authorityId: z.string().describe("Must exactly match an id from the curated authority list."),
  confidence: z.enum(["high", "medium", "low"]),
  reason: z.string().describe("1-2 sentences, under ~500 characters, explaining the match or uncertainty."),
});
export type AuthorityCandidate = z.infer<typeof AuthorityCandidate>;

export const AuthorityMatchResult = z.object({
  candidates: z.array(AuthorityCandidate).describe("Up to 3 candidates, ranked by confidence."),
  // Empty candidates + this flag is a valid, expected output —
  // "no confident match" beats a fabricated authority every time.
  noConfidentMatch: z.boolean(),
});
export type AuthorityMatchResult = z.infer<typeof AuthorityMatchResult>;

// ---------------------------------------------------------------------------
// Call 3 — Request Generation (AI-facing)
// ---------------------------------------------------------------------------

export const RequestQuestion = z.object({
  id: z.string().describe("A short unique id for this question, e.g. q1, q2."),
  text: z.string().describe("The request question text, under ~500 characters."),
  // Rough self-check the generator should reason about, refined later
  // by validateRequest()'s AI pass — not authoritative on its own.
  seeksRecordedInformation: z.boolean(),
});
export type RequestQuestion = z.infer<typeof RequestQuestion>;

export const GeneratedRequest = z.object({
  authorityId: z.string().describe("Must exactly match the target authority id provided in the prompt."),
  questions: z.array(RequestQuestion).describe("1 to 6 questions."),
});
export type GeneratedRequest = z.infer<typeof GeneratedRequest>;

// ---------------------------------------------------------------------------
// Request validation — hybrid: deterministic checks + AI checks.
// DeterministicCheck / RequestValidation are built in code, never passed
// to generateObject — safe to keep as-is. AiRequestCheck / QuestionIssue
// ARE passed to generateObject — describe(), not min/max.
// ---------------------------------------------------------------------------

export const DeterministicCheck = z.object({
  requiredFieldsPresent: z.boolean(),
  authorityExistsInDataset: z.boolean(),
  withinCharacterLimits: z.boolean(),
  questionCountValid: z.boolean(),
});
export type DeterministicCheck = z.infer<typeof DeterministicCheck>;

export const QuestionIssue = z.object({
  questionId: z.string().describe("Must match the id of the flagged question."),
  issue: z.enum(["seeks_explanation_not_record", "vague", "unclear_time_period", "other"]),
  // Required-but-nullable (not optional) keeps this strict-schema
  // compatible while still representing "no safe rewrite available".
  // This pattern is fine under OpenAI strict mode — it's length/count
  // constraints that break it, not nullable fields.
  suggestion: z.string().nullable().describe("A concrete one-sentence rewrite, or null if none applies."),
});
export type QuestionIssue = z.infer<typeof QuestionIssue>;

export const AiRequestCheck = z.object({
  informationSeekingIntent: z.boolean(),
  // An empty array explicitly represents "no issues".
  issues: z.array(QuestionIssue),
});
export type AiRequestCheck = z.infer<typeof AiRequestCheck>;

export const RequestValidation = z.object({
  deterministic: DeterministicCheck,
  ai: AiRequestCheck,
  // Fail closed: if either half is missing/errored, this must be false —
  // never default to true because "nothing said no" (OPTIMIZATION §3).
  readyToSubmit: z.boolean(),
});
export type RequestValidation = z.infer<typeof RequestValidation>;

// ---------------------------------------------------------------------------
// Submission / Status — built in code from route input, never passed to
// generateObject as a response schema. Safe to keep constraints.
// ---------------------------------------------------------------------------

export const Submission = z.object({
  id: z.string().min(1),
  authorityId: z.string().min(1),
  questions: z.array(RequestQuestion),
  // Hackathon scope: no real portal integration. This is always a
  // clearly labelled simulated submission — see lib/services/requestService.ts.
  submittedAt: z.string().datetime(),
  registrationNumber: z.string().min(1),
});
export type Submission = z.infer<typeof Submission>;

export const StatusCode = z.enum([
  "submitted",
  "under_process",
  "transferred",
  "response_received",
  "rejected",
  "no_response_overdue",
]);
export type StatusCode = z.infer<typeof StatusCode>;

export const StatusEvent = z.object({
  submissionId: z.string().min(1),
  officialStatus: StatusCode,
  officialStatusRaw: z.string().min(1), // verbatim-style official label
  source: z.literal("official"),
  occurredAt: z.string().datetime(),
});
export type StatusEvent = z.infer<typeof StatusEvent>;

// AI-facing (Status Interpretation response shape) — describe(), not min/max.
export const StatusInterpretation = z.object({
  submissionId: z.string().min(1),
  explanation: z.string().describe("1-2 plain-language sentences, under ~500 characters."),
  whatToDoNow: z.string().describe("What the citizen needs to do right now, under ~500 characters."),
  source: z.literal("ai_interpretation"),
});
export type StatusInterpretation = z.infer<typeof StatusInterpretation>;

// ---------------------------------------------------------------------------
// Official response + response analysis
// ---------------------------------------------------------------------------

export const OfficialResponse = z.object({
  submissionId: z.string().min(1),
  rawText: z.string().min(1),
  receivedAt: z.string().datetime(),
  source: z.literal("official"),
});
export type OfficialResponse = z.infer<typeof OfficialResponse>;

// AI-facing — describe(), not min/max.
export const QuestionAssessment = z.object({
  questionId: z.string().describe("Must match the id of the original question."),
  outcome: z.enum(["answered", "partially_addressed", "not_addressed", "refused"]),
  explanation: z.string().describe("1 sentence, under ~400 characters, using cautious/hedged language."),
});
export type QuestionAssessment = z.infer<typeof QuestionAssessment>;

export const ResponseAnalysis = z.object({
  submissionId: z.string().min(1),
  perQuestion: z.array(QuestionAssessment).describe("One assessment per original question."),
  overallAssessment: z.string().describe("2-4 sentences, under ~600 characters, written for the citizen."),
  source: z.literal("ai_interpretation"),
});
export type ResponseAnalysis = z.infer<typeof ResponseAnalysis>;

// ---------------------------------------------------------------------------
// Next-action guidance
// ---------------------------------------------------------------------------

export const NextActionType = z.enum([
  "no_action_needed",
  "review_missing_information",
  "consider_first_appeal",
  "continue_tracking",
  "consult_official_process",
]);
export type NextActionType = z.infer<typeof NextActionType>;

// AI-facing — describe(), not min/max.
export const NextAction = z.object({
  submissionId: z.string().min(1),
  action: NextActionType,
  explanation: z.string().describe("1-2 sentences, under ~500 characters. Guidance, not a legal conclusion."),
  source: z.literal("ai_recommendation"),
});
export type NextAction = z.infer<typeof NextAction>;

// ---------------------------------------------------------------------------
// Express route — citizen-authored draft, authority chosen upfront by
// the citizen (no AI matching). Deliberately separate from
// RequestQuestion (Guided's AI-generated shape): a citizen-written
// question has no seeksRecordedInformation self-check to assert.
// ---------------------------------------------------------------------------
export const ExpressQuestion = z.object({
  id: z.string().min(1),
  text: z.string().max(500), // no .min(1) — blank is a valid mid-draft state
});
export type ExpressQuestion = z.infer<typeof ExpressQuestion>;

export const ExpressStage = z.enum(["draft", "checked", "submitted"]);
export type ExpressStage = z.infer<typeof ExpressStage>;

// AI-facing (Express authority-fit check) — describe(), not min/max,
// same strict-mode-safe pattern as AuthorityCandidate above.
export const ExpressAuthorityFit = z.object({
  matches: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
  reason: z.string().describe("1-2 sentences, under ~400 characters, explaining the fit or the mismatch."),
  suggestedAuthorityId: z
    .string()
    .nullable()
    .describe(
      "Must exactly match an id from the curated authority list. Populated only when matches is false and a clearly better authority is identifiable; null otherwise.",
    ),
});
export type ExpressAuthorityFit = z.infer<typeof ExpressAuthorityFit>;