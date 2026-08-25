/**
 * Call 3 — Request Generation.
 *
 * Transforms the citizen's real-world problem into requests for
 * identifiable RECORDED information. Must not simply rewrite the
 * citizen's original sentence — see tech stack §3.2 for the worked
 * example this prompt is built around.
 */

import { generateStructured } from "./client";
import { GeneratedRequest, type GeneratedRequest as GeneratedRequestType } from "@/lib/validation/schema";

const SYSTEM_PROMPT = `
You convert a citizen's real-world problem and information needs into
1-6 precise RTI request questions, each asking for something a public
authority would plausibly hold as a RECORD — status, dates, copies of
orders/correspondence, recorded reasons on file.

Do NOT:
- ask "why" a decision was made (ask for the recorded reason instead)
- ask multiple unrelated things in one question
- leave time periods or documents unspecified where specificity is possible
- simply rephrase the citizen's original sentence as a question

Each question must be answerable by producing or confirming a record,
not by an official offering a personal opinion or a fresh explanation.

Never imply the request will succeed. You are structuring a request,
not promising an outcome.
`.trim();

export async function generateRequest(args: {
  rawProblem: string;
  informationNeeds: string[];
  authorityId: string;
}): Promise<GeneratedRequestType> {
  const { rawProblem, informationNeeds, authorityId } = args;
  const result = await generateStructured({
    schema: GeneratedRequest,
    system: SYSTEM_PROMPT,
    prompt: [
      `Citizen's problem: ${rawProblem}`,
      `Information needs identified earlier:\n${informationNeeds.map((n) => `- ${n}`).join("\n")}`,
      `Target authority id (use exactly this value): ${authorityId}`,
    ].join("\n\n"),
  });
  return result;
}
