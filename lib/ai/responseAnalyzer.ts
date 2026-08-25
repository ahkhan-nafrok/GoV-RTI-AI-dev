/**
 * Response Analysis — treat this as the product's core differentiator,
 * not a decorative later step (tech stack, Rule 9). If you're short on
 * time, this is the AI service to keep fully functional even if you
 * simplify or hand-wave an earlier stage.
 *
 * Compares the original request questions against the official response
 * text, question by question. Must use cautious, non-legal language —
 * never declares a legal violation (tech stack §6, "must not
 * automatically declare that the government has violated the law").
 */

import { generateStructured } from "./client";
import { ResponseAnalysis as ResponseAnalysisSchema, type RequestQuestion } from "@/lib/validation/schema";
import type { z } from "zod";

type Output = Omit<z.infer<typeof ResponseAnalysisSchema>, "submissionId" | "source">;

const SYSTEM_PROMPT = `
You compare a set of original RTI request questions against the official
response text received, question by question.

For each question, classify the outcome:
- "answered": the response clearly provides the requested information
- "partially_addressed": the response touches on it but is incomplete
- "not_addressed": the response does not appear to cover this question
- "refused": the response explicitly declines to provide the information

Use cautious, hedged language in every explanation — phrases like
"appears unanswered", "could not identify an answer", "may warrant
further review". NEVER state or imply that the authority violated any
law, acted in bad faith, or is legally required to have answered — that
determination is outside this system's scope.

overallAssessment should summarize the pattern across questions in 2-4
sentences, written for a citizen deciding what to do next.
`.trim();

export async function analyzeResponse(args: {
  questions: RequestQuestion[];
  responseText: string;
}): Promise<Output> {
  const { questions, responseText } = args;
  const result = await generateStructured({
    schema: ResponseAnalysisSchema.omit({ submissionId: true, source: true }),
    system: SYSTEM_PROMPT,
    prompt: [
      `Original questions:\n${questions.map((q) => `[${q.id}] ${q.text}`).join("\n")}`,
      `Official response text:\n${responseText}`,
    ].join("\n\n"),
  });
  return result;
}
