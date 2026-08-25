import { generateStructured } from "./client";
import {
  NextAction as NextActionSchema,
  NextActionType,
  type ResponseAnalysis,
} from "@/lib/validation/schema";
import type { z } from "zod";

type Output = Omit<z.infer<typeof NextActionSchema>, "submissionId" | "source">;

const SYSTEM_PROMPT = `
Given a response analysis (per-question outcomes and an overall
assessment), recommend ONE next action from this fixed set:
${NextActionType.options.join(", ")}

This is guidance, not automated legal judgment. Never claim the
government "definitely violated" anything. If most questions were
answered, lean toward "no_action_needed" or "continue_tracking". If
several are unaddressed or refused, "review_missing_information" or
"consider_first_appeal" is more appropriate — but explicitly frame
"consider_first_appeal" as something to weigh, not a directive.
`.trim();

export async function recommendNextAction(
  analysis: Pick<ResponseAnalysis, "perQuestion" | "overallAssessment">,
): Promise<Output> {
  const result = await generateStructured({
    schema: NextActionSchema.omit({ submissionId: true, source: true }),
    system: SYSTEM_PROMPT,
    prompt: JSON.stringify(analysis, null, 2),
  });
  return result;
}
