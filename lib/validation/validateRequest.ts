/**
 * validateRequest() — shared by every route that needs it (currently
 * Guided only; keep the signature route-agnostic so an Express route can
 * call this unchanged later — see OPTIMIZATION_AND_SECURITY.md §7).
 *
 * Deterministic checks run first and never invoke the model (Rule 6).
 * The AI check only runs if deterministic checks pass, since there's no
 * point spending a model call on a structurally broken request.
 *
 * Fails CLOSED: any error/timeout in the AI half results in
 * readyToSubmit: false, never true-by-default.
 */

import { getAuthorityById } from "@/lib/authorities/search";
import { checkRequestQuality } from "@/lib/ai/requestQualityCheck";
import { AiServiceError } from "@/lib/ai/client";
import {
  type DeterministicCheck,
  type RequestQuestion,
  type RequestValidation,
} from "./schema";

const MAX_QUESTION_LENGTH = 500;
const MAX_QUESTIONS = 6;

function runDeterministicChecks(args: {
  authorityId: string;
  questions: RequestQuestion[];
}): DeterministicCheck {
  const { authorityId, questions } = args;

  return {
    requiredFieldsPresent: questions.every((q) => q.id.length > 0 && q.text.trim().length > 0),
    authorityExistsInDataset: getAuthorityById(authorityId) !== undefined,
    withinCharacterLimits: questions.every((q) => q.text.length <= MAX_QUESTION_LENGTH),
    questionCountValid: questions.length > 0 && questions.length <= MAX_QUESTIONS,
  };
}

export async function validateRequest(args: {
  authorityId: string;
  questions: RequestQuestion[];
}): Promise<RequestValidation> {
  const deterministic = runDeterministicChecks(args);
  const deterministicPassed = Object.values(deterministic).every(Boolean);

  if (!deterministicPassed) {
    return {
      deterministic,
      ai: { informationSeekingIntent: false, issues: [] },
      readyToSubmit: false,
    };
  }

  try {
    const ai = await checkRequestQuality(args.questions);
    const readyToSubmit = ai.informationSeekingIntent && ai.issues.length === 0;
    return { deterministic, ai, readyToSubmit };
  } catch (error) {
    // Fail closed — an AI-check failure is NOT a pass (OPTIMIZATION §3).
    if (error instanceof AiServiceError) {
      return {
        deterministic,
        ai: { informationSeekingIntent: false, issues: [] },
        readyToSubmit: false,
      };
    }
    throw error;
  }
}
