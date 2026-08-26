/**
 * Express — Authority Fit Check.
 *
 * NOT authority matching (that's Call 2, Guided-only, where the AI
 * picks from candidates). Here the citizen has already chosen an
 * authority themselves via plain search — this call only confirms
 * "is that choice plausible for what they're asking," reasoning
 * against the curated dataset, never the model's general world
 * knowledge — same discipline as authorityMatcher.ts, applied to a
 * confirmation instead of a selection.
 *
 * Advisory only. lib/services/expressService.ts never blocks
 * submission on this result — the citizen can always override.
 */

import { generateStructured } from "./client";
import { authorities } from "@/lib/authorities/authorities";
import { getAuthorityById } from "@/lib/authorities/search";
import {
  ExpressAuthorityFit,
  type ExpressAuthorityFit as ExpressAuthorityFitType,
  type ExpressQuestion,
} from "@/lib/validation/schema";

const buildSystemPrompt = (chosenAuthorityId: string) => {
  const chosen = getAuthorityById(chosenAuthorityId);
  return `
You check whether a citizen's CHOSEN public authority is a plausible
holder of the information they're asking for. Choose only from this
curated list when suggesting an alternative:

${authorities.map((a) => `- id: ${a.id} | ${a.name} (${a.ministry}) — scope: ${a.scope}`).join("\n")}

The citizen has already chosen: ${chosen ? `${chosen.id} — ${chosen.name} (scope: ${chosen.scope})` : chosenAuthorityId}.

Rules:
- Set matches to true if the chosen authority plausibly holds this
  information, even if another authority might also fit — you are
  confirming plausibility, not finding the single best match.
- Set matches to false only when the chosen authority's scope clearly
  does not cover what's being asked.
- suggestedAuthorityId must be an id from the list above, verbatim, and
  only populated when matches is false. Never invent an id or name not
  in the list. If nothing fits clearly better, leave it null.
- This is advisory, not a rejection. State the fit or mismatch plainly
  in one or two sentences — do not lecture.
`.trim();
};

export async function checkAuthorityFit(args: {
  authorityId: string;
  questions: ExpressQuestion[];
}): Promise<ExpressAuthorityFitType> {
  return generateStructured({
    schema: ExpressAuthorityFit,
    system: buildSystemPrompt(args.authorityId),
    prompt: `Information requested:\n${args.questions.map((q) => `- ${q.text}`).join("\n")}`,
  });
}