/**
 * AI half of validateRequest() — semantic checks only. Deterministic
 * checks (required fields, char limits, schema validity, authority
 * exists in dataset) live in lib/validation/validateRequest.ts and must
 * NEVER be routed through this file or any LLM call (tech stack, Rule 6).
 */

import { generateStructured } from "./client";
import { AiRequestCheck, type AiRequestCheck as AiRequestCheckType, type RequestQuestion } from "@/lib/validation/schema";

const SYSTEM_PROMPT = `
You review a set of draft RTI request questions for quality issues.

For each question, flag it if it:
- seeks an explanation/opinion rather than a record ("seeks_explanation_not_record")
- is vague about what information or document is being requested ("vague")
- has an unclear or missing time period where one would matter ("unclear_time_period")
- has some other structural problem ("other")

Only flag genuine issues. A well-formed, specific, record-seeking
question should not be flagged. Where you flag an issue, include a
concrete one-sentence suggested rewrite.

Also assess informationSeekingIntent: true only if the set of questions,
taken together, are genuinely asking for recorded information rather than
functioning as a complaint or demand for action in question form.
`.trim();

export async function checkRequestQuality(
  questions: RequestQuestion[],
): Promise<AiRequestCheckType> {
  return generateStructured({
    schema: AiRequestCheck,
    system: SYSTEM_PROMPT,
    prompt: questions.map((q) => `[${q.id}] ${q.text}`).join("\n"),
  });
}
