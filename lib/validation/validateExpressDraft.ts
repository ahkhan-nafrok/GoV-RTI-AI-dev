/**
 * Express validation — mirrors validateRequest.ts's discipline
 * (deterministic first, AI only if that passes, fail closed on AI
 * error) but scoped to Express. Deliberately NO question-quality AI
 * check here — Express does not "enhance" the citizen's own wording;
 * the only AI involvement in this route is authorityFit.
 */

import { getAuthorityById } from "@/lib/authorities/search";
import { checkAuthorityFit } from "@/lib/ai/expressAuthorityFit";
import { AiServiceError } from "@/lib/ai/client";
import type { DeterministicCheck, ExpressAuthorityFit, ExpressQuestion } from "./schema";

const MAX_QUESTION_LENGTH = 500;
const MAX_QUESTIONS = 6;

export function runExpressDeterministicChecks(args: {
  authorityId: string;
  questions: ExpressQuestion[];
}): DeterministicCheck {
  const { authorityId, questions } = args;
  return {
    requiredFieldsPresent: questions.every((q) => q.id.length > 0 && q.text.trim().length > 0),
    authorityExistsInDataset: getAuthorityById(authorityId) !== undefined,
    withinCharacterLimits: questions.every((q) => q.text.length <= MAX_QUESTION_LENGTH),
    questionCountValid: questions.length > 0 && questions.length <= MAX_QUESTIONS,
  };
}

const FAILED_CLOSED_FIT: ExpressAuthorityFit = {
  matches: false,
  confidence: "low",
  reason: "We couldn't confirm this automatically — review your authority choice before continuing.",
  suggestedAuthorityId: null,
};

export async function validateExpressDraft(args: {
  authorityId: string;
  questions: ExpressQuestion[];
}): Promise<{ deterministic: DeterministicCheck; authorityFit: ExpressAuthorityFit }> {
  const deterministic = runExpressDeterministicChecks(args);
  const deterministicPassed = Object.values(deterministic).every(Boolean);

  if (!deterministicPassed) {
    return { deterministic, authorityFit: FAILED_CLOSED_FIT };
  }

  try {
    const authorityFit = await checkAuthorityFit(args);
    return { deterministic, authorityFit };
  } catch (error) {
    if (error instanceof AiServiceError) {
      return { deterministic, authorityFit: FAILED_CLOSED_FIT };
    }
    throw error;
  }
}