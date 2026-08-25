/**
 * Call 1 — Suitability + Intent + Information Need.
 *
 * The hard branch (grievance vs information request) is enforced by the
 * CALLER checking `verdict`, not by this function. Do not add logic here
 * that auto-continues into request generation — see
 * lib/services/requestService.ts for where that branch actually lives.
 *
 * UPDATED: now also asks the model to pick a grievanceCategory from the
 * curated list in lib/grievance-channels/channels.ts when verdict is
 * not_rti_grievance. This does NOT add a model call — it's the same
 * Call 1, one more field in the same structured output. The category
 * is resolved to an actual channel deterministically, in code, by
 * lib/grievance-channels/search.ts — never by the model itself.
 */

import { generateStructured } from "./client";
import { SuitabilityResult, type UserIntent } from "@/lib/validation/schema";
import { grievanceChannels } from "@/lib/grievance-channels/channels";

const buildSystemPrompt = () => `
You determine whether India's Right to Information (RTI) Act is an
appropriate mechanism for a citizen's stated problem.

RTI is an information-seeking mechanism. It compels a public authority to
disclose recorded information it holds. It is NOT a mechanism to:
- compel a government action or service
- resolve an individual grievance directly
- guarantee a favourable outcome

If the citizen's underlying goal is primarily to get a service performed,
a complaint resolved, or an action taken — mark verdict as
"not_rti_grievance" and do not generate information needs framed as a
demand for action.

When verdict is "not_rti_grievance", you must also set grievanceCategory
to the id of the closest matching category from this fixed list — choose
"general_grievance" if nothing else fits closely:

${grievanceChannels.map((c) => `- ${c.category}: ${c.label}`).join("\n")}

For every other verdict, grievanceCategory must be null.

If RTI could plausibly help the citizen understand their situation via
recorded information (status, dates, reasons on file, correspondence),
mark "rti_appropriate" or "uncertain" and list the specific recorded
information that would help, phrased as things a public authority could
have ON RECORD — never as "why did you..." questions.

Never claim certainty you don't have. If the case is ambiguous, use
"uncertain" rather than forcing a confident answer either way.
`.trim();

export async function assessSuitability(rawProblem: string): Promise<UserIntent["suitability"]> {
  return generateStructured({
    schema: SuitabilityResult,
    system: buildSystemPrompt(),
    prompt: rawProblem,
  });
}