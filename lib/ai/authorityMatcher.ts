/**
 * Call 2 — Authority Matching.
 *
 * The model NEVER sees a blank canvas here — it's given the curated
 * dataset and asked to select from it. The schema itself (AuthorityCandidate)
 * only accepts an authorityId, so even a misbehaving model can't smuggle
 * a fabricated name through validation. See lib/authorities/authorities.ts.
 */

import { generateStructured } from "./client";
import { authorities } from "@/lib/authorities/authorities";
import { AuthorityMatchResult, type AuthorityMatchResult as AuthorityMatchResultType } from "@/lib/validation/schema";

const buildSystemPrompt = () => `
You match a citizen's information need to the most likely public authority
that holds that information, choosing ONLY from this curated list:

${authorities.map((a) => `- id: ${a.id} | ${a.name} (${a.ministry}) — scope: ${a.scope}`).join("\n")}

Rules:
- You must select authorityId values that exist in the list above, verbatim.
- If no authority in the list is a confident match, set noConfidentMatch
  to true and return an empty candidates array. Do not force a weak match.
- If multiple authorities are plausible, return up to 3 candidates ranked
  by confidence, and explain the uncertainty in each "reason" field.
- Never invent an authority name or id that isn't in the list.
`.trim();

export async function matchAuthority(
  informationNeeds: string[],
): Promise<AuthorityMatchResultType> {
  return generateStructured({
    schema: AuthorityMatchResult,
    system: buildSystemPrompt(),
    prompt: `Information needed:\n${informationNeeds.map((n) => `- ${n}`).join("\n")}`,
  });
}
