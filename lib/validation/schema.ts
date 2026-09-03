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
 *  - Authority jurisdiction is represented separately from authority identity
 *    so the matcher can distinguish Central / State / Local / Institutional
 *    records without inventing an authority.
 *
 * ---------------------------------------------------------------------
 * AI STRICT-OUTPUT COMPATIBILITY
 *
 * OpenAI structured-output "strict" JSON Schema mode rejects:
 *  - minLength
 *  - maxLength
 *  - minItems
 *  - maxItems
 *
 * AI-facing schemas below therefore use `.describe()` to communicate
 * length/count guidance instead of hard Zod constraints.
 *
 * Hard enforcement of limits still happens in the deterministic layer
 * (lib/validation/validateRequest.ts).
 *
 * Schemas that are NEVER passed to generateObject() /
 * generateStructured() keep their Zod constraints.
 * ---------------------------------------------------------------------
 */

import { z } from "zod";

// ---------------------------------------------------------------------------
// Provenance — identifies who/what produced a value.
// ---------------------------------------------------------------------------

export const SourceTag = z.enum([
  "official",
  "ai_interpretation",
  "ai_recommendation",
]);

export type SourceTag = z.infer<typeof SourceTag>;

// ---------------------------------------------------------------------------
// Jurisdiction — identifies the government/institutional level responsible
// for the relevant record.
//
// This is intentionally separate from Authority identity.
// An authority can be centrally administered while a particular record/
// service is actually maintained by a State, Local, or Institutional body.
// ---------------------------------------------------------------------------

export const AuthorityJurisdiction = z.enum([
  "central",
  "state",
  "local",
  "institutional",
]);

export type AuthorityJurisdiction = z.infer<
  typeof AuthorityJurisdiction
>;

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

// Closed enum, built from lib/grievance-channels/channels.ts ids.
// The model selects from this list (Call 1) — it can never invent a
// destination, same guarantee as AuthorityCandidate.authorityId.
export const GrievanceCategory = z.enum([
  "scholarship_delay",
  "education_issue",
  "exam_issue",
  "passport_delay",
  "aadhaar_issue",
  "pf_issue",
  "pension_grievance",
  "ration_card",
  "mgnrega_wage",
  "municipal_service",
  "road_infrastructure",
  "water_supply",
  "electricity_service",
  "police_complaint",
  "tax_issue",
  "gst_issue",
  "railway_issue",
  "transport_issue",
  "health_service",
  "housing_issue",
  "telecom_issue",
  "consumer_complaint",
  "general_grievance",
]);

export type GrievanceCategory = z.infer<typeof GrievanceCategory>;

export const SuitabilityResult = z.object({
  verdict: SuitabilityVerdict,

  reasoningSummary: z
    .string()
    .describe(
      "1-3 plain-language sentences explaining the verdict. Keep under ~800 characters."
    ),

  informationNeeds: z
    .array(
      z
        .string()
        .describe(
          "A single recorded-information need, under ~300 characters."
        )
    )
    .describe(
      "0 to 8 items. Empty when verdict is not_rti_grievance."
    ),

  // Required-but-nullable.
  // Populated only when verdict is "not_rti_grievance".
  // requestService.ts should still enforce the semantic rule
  // deterministically after AI output.
  grievanceCategory: GrievanceCategory.nullable().describe(
    "Required when verdict is not_rti_grievance — the closest matching category from the fixed list, or general_grievance if nothing else fits. Null for every other verdict."
  ),

  source: z
    .literal("ai_interpretation")
    .describe(
      "Identifies this suitability analysis as an AI interpretation of the citizen's description."
    ),
});

export type SuitabilityResult = z.infer<typeof SuitabilityResult>;

export const UserIntent = z.object({
  // Citizen-authored input.
  // This intentionally does NOT carry an AI source tag.
  rawProblem: z.string().min(1).max(2000),

  subjectMatter: z.string().min(1).max(200),

  suitability: SuitabilityResult,
});

export type UserIntent = z.infer<typeof UserIntent>;

// ---------------------------------------------------------------------------
// Authorities — curated dataset, never AI-invented (Rule 1).
//
// NOT passed to generateObject() as a response schema. It is supplied as
// prompt context and validated deterministically.
//
// `jurisdiction` is optional for backward compatibility with the existing
// curated dataset. Existing entries without it should be treated as
// "central" by the application until explicitly classified otherwise.
// ---------------------------------------------------------------------------

export const Authority = z.object({
  id: z.string().min(1),

  name: z.string().min(1),

  ministry: z.string().min(1),

  department: z.string().optional(),

  // Backward-compatible:
  // existing authority entries may omit this and are semantically central.
  jurisdiction: AuthorityJurisdiction.optional(),

  scope: z.string().min(1),
});

export type Authority = z.infer<typeof Authority>;

// ---------------------------------------------------------------------------
// AI-facing (Call 2 response shape)
//
// IMPORTANT:
// authorityId remains a string rather than a Zod enum because the actual
// allowed IDs live in the curated authority dataset.
//
// Deterministic code MUST verify that authorityId exists in `authorities`.
// Zod only verifies that the AI returned a string.
// ---------------------------------------------------------------------------

export const AuthorityCandidate = z.object({
  authorityId: z
    .string()
    .describe(
      "Must exactly match an id from the curated authority list. Never output an authority name in this field."
    ),

  confidence: z.enum(["high", "medium", "low"]),

  reason: z
    .string()
    .describe(
      "1-2 sentences, under ~500 characters, explaining the match or uncertainty."
    ),

  source: z
    .literal("ai_recommendation")
    .describe(
      "Identifies this authority selection as an AI recommendation based on the curated authority context."
    ),
});

export type AuthorityCandidate = z.infer<typeof AuthorityCandidate>;

export const AuthorityMatchResult = z.object({
  candidates: z
    .array(AuthorityCandidate)
    .describe(
      "Up to 3 candidates, ranked from strongest to weakest match. Empty when there is no safe match."
    ),

  noConfidentMatch: z
    .boolean()
    .describe(
      "True when no candidate is sufficiently reliable to recommend. When true, candidates should not contain a high-confidence recommendation."
    ),

  source: z
    .literal("ai_recommendation")
    .describe(
      "Identifies the authority matching result as an AI recommendation."
    ),
});

export type AuthorityMatchResult = z.infer<typeof AuthorityMatchResult>;

// ---------------------------------------------------------------------------
// Call 3 — Request Generation (AI-facing)
// ---------------------------------------------------------------------------

export const RequestQuestion = z.object({
  id: z
    .string()
    .describe(
      "A short unique id for this question, e.g. q1, q2."
    ),

  text: z
    .string()
    .describe(
      "The request question text, under ~500 characters. Ask for recorded information or existing records, not explanations or actions."
    ),

  // Rough self-check the generator should reason about, refined later
  // by validateRequest()'s AI pass — not authoritative on its own.
  seeksRecordedInformation: z
    .boolean()
    .describe(
      "True only when the question seeks existing records, documents, data, status, dates, amounts, decisions, correspondence, or other recorded information."
    ),

  // Additional semantic safety check.
  // This helps prevent the generator from silently changing what the
  // citizen originally wanted to know.
  preservesUserIntent: z
    .boolean()
    .describe(
      "True only when the question preserves the citizen's original intent without adding unsupported facts, assumptions, accusations, dates, amounts, decisions, or outcomes."
    ),

  source: z
    .literal("ai_recommendation")
    .describe(
      "Identifies this question as AI-generated guidance based on the citizen's information need."
    ),
});

export type RequestQuestion = z.infer<typeof RequestQuestion>;

export const GeneratedRequest = z.object({
  authorityId: z
    .string()
    .describe(
      "Must exactly match the target authority id provided in the prompt. Never output a free-text authority name."
    ),

  questions: z
    .array(RequestQuestion)
    .describe(
      "1 to 6 concise RTI questions. Questions should request recorded information and avoid demanding explanations, actions, opinions, or hypothetical answers."
    ),

  source: z
    .literal("ai_recommendation")
    .describe(
      "Identifies this request as AI-generated guidance."
    ),
});

export type GeneratedRequest = z.infer<typeof GeneratedRequest>;

// ---------------------------------------------------------------------------
// Request validation — hybrid: deterministic checks + AI checks.
//
// DeterministicCheck / RequestValidation are built in code, never passed
// to generateObject() — safe to keep strict Zod constraints.
//
// AiRequestCheck / QuestionIssue ARE passed to generateObject() and therefore
// use describe(), not min/max.
// ---------------------------------------------------------------------------

export const DeterministicCheck = z.object({
  requiredFieldsPresent: z.boolean(),

  authorityExistsInDataset: z.boolean(),

  withinCharacterLimits: z.boolean(),

  questionCountValid: z.boolean(),

  // Additional consistency checks for the generated request.
  // These are deterministic properties and should be calculated by
  // validateRequest.ts rather than trusted from the AI.
  authorityIdConsistent: z.boolean(),

  questionIdsUnique: z.boolean(),
});

export type DeterministicCheck = z.infer<typeof DeterministicCheck>;

export const QuestionIssue = z.object({
  questionId: z
    .string()
    .describe(
      "Must match the id of the flagged question."
    ),

  issue: z.enum([
    "seeks_explanation_not_record",
    "vague",
    "unclear_time_period",
    "unsupported_assumption",
    "changes_user_intent",
    "other",
  ]),

  // Required-but-nullable keeps strict-schema compatibility while still
  // representing "no safe rewrite available".
  suggestion: z
    .string()
    .nullable()
    .describe(
      "A concrete one-sentence rewrite, or null if no safe rewrite applies."
    ),

  source: z
    .literal("ai_interpretation")
    .describe(
      "Identifies this issue assessment as an AI interpretation."
    ),
});

export type QuestionIssue = z.infer<typeof QuestionIssue>;

export const AiRequestCheck = z.object({
  informationSeekingIntent: z.boolean(),

  // An empty array explicitly represents "no issues".
  issues: z
    .array(QuestionIssue)
    .describe(
      "All detected issues with the generated questions. Empty when the questions are acceptable."
    ),

  source: z
    .literal("ai_interpretation")
    .describe(
      "Identifies this validation as an AI interpretation."
    ),
});

export type AiRequestCheck = z.infer<typeof AiRequestCheck>;

export const RequestValidation = z.object({
  deterministic: DeterministicCheck,

  ai: AiRequestCheck,

  // Fail closed:
  // if either half is missing/errored, this must be false.
  // Never default to true because "nothing said no".
  readyToSubmit: z.boolean(),
});

export type RequestValidation = z.infer<typeof RequestValidation>;

// ---------------------------------------------------------------------------
// Submission / Status — built in code from route input, never passed to
// generateObject() as a response schema.
//
// Safe to keep hard Zod constraints here.
// ---------------------------------------------------------------------------

export const Submission = z.object({
  id: z.string().min(1),

  authorityId: z.string().min(1),

  questions: z.array(RequestQuestion),

  // Hackathon scope: no real portal integration.
  // This is always a clearly labelled simulated submission —
  // see lib/services/requestService.ts.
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

  officialStatusRaw: z.string().min(1),

  source: z.literal("official"),

  occurredAt: z.string().datetime(),
});

export type StatusEvent = z.infer<typeof StatusEvent>;

// ---------------------------------------------------------------------------
// AI-facing (Status Interpretation response shape)
// ---------------------------------------------------------------------------

export const StatusInterpretation = z.object({
  submissionId: z.string().min(1),

  explanation: z
    .string()
    .describe(
      "1-2 plain-language sentences, under ~500 characters."
    ),

  whatToDoNow: z
    .string()
    .describe(
      "What the citizen needs to do right now, under ~500 characters."
    ),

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
  questionId: z
    .string()
    .describe(
      "Must match the id of the original question."
    ),

  outcome: z.enum([
    "answered",
    "partially_addressed",
    "not_addressed",
    "refused",
  ]),

  explanation: z
    .string()
    .describe(
      "1 sentence, under ~400 characters, using cautious/hedged language."
    ),

  source: z
    .literal("ai_interpretation")
    .describe(
      "Identifies this assessment as an AI interpretation of the official response."
    ),
});

export type QuestionAssessment = z.infer<typeof QuestionAssessment>;

export const ResponseAnalysis = z.object({
  submissionId: z.string().min(1),

  perQuestion: z
    .array(QuestionAssessment)
    .describe(
      "One assessment per original question."
    ),

  overallAssessment: z
    .string()
    .describe(
      "2-4 sentences, under ~600 characters, written for the citizen."
    ),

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

  explanation: z
    .string()
    .describe(
      "1-2 sentences, under ~500 characters. Guidance, not a legal conclusion."
    ),

  source: z.literal("ai_recommendation"),
});

export type NextAction = z.infer<typeof NextAction>;

// ---------------------------------------------------------------------------
// Express route — citizen-authored draft, authority chosen upfront by
// the citizen (no AI matching).
//
// Deliberately separate from RequestQuestion (Guided's AI-generated shape):
// a citizen-written question has no seeksRecordedInformation or
// preservesUserIntent self-check to assert.
// ---------------------------------------------------------------------------

export const ExpressQuestion = z.object({
  id: z.string().min(1),

  text: z.string().max(500),
});

export type ExpressQuestion = z.infer<typeof ExpressQuestion>;

export const ExpressStage = z.enum([
  "draft",
  "checked",
  "submitted",
]);

export type ExpressStage = z.infer<typeof ExpressStage>;

// ---------------------------------------------------------------------------
// AI-facing (Express authority-fit check)
//
// The AI can recommend a better authority only by ID from the curated
// authority dataset. It can never invent a destination name.
// ---------------------------------------------------------------------------

export const ExpressAuthorityFit = z.object({
  matches: z.boolean(),

  confidence: z.enum(["high", "medium", "low"]),

  reason: z
    .string()
    .describe(
      "1-2 sentences, under ~400 characters, explaining the fit or the mismatch."
    ),

  suggestedAuthorityId: z
    .string()
    .nullable()
    .describe(
      "Must exactly match an id from the curated authority list. Populated only when matches is false and a clearly better authority is identifiable; null otherwise."
    ),

  source: z
    .literal("ai_recommendation")
    .describe(
      "Identifies this authority-fit assessment as an AI recommendation."
    ),
});

export type ExpressAuthorityFit = z.infer<
  typeof ExpressAuthorityFit
>;