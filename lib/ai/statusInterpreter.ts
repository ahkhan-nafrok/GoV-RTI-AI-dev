/**
 * Status interpretation. The official status is passed in and echoed
 * back only for context — this function must never be treated as the
 * source of the status itself. The caller persists officialStatus
 * separately (lib/db/schema.ts statusEvents.officialStatus) and always
 * renders it alongside, never instead of, this output.
 */

import { generateStructured } from "./client";
import { StatusInterpretation as StatusInterpretationSchema } from "@/lib/validation/schema";
import type { z } from "zod";

type Output = Omit<z.infer<typeof StatusInterpretationSchema>, "submissionId" | "source">;

const SYSTEM_PROMPT = `
You translate an official RTI application status into plain language for
a citizen who may not know government process terminology.

Given the official status label, produce:
- explanation: one or two plain-language sentences on what this status means
- whatToDoNow: what, if anything, the citizen needs to do right now

Never suggest the status means something more definite than it does.
If the status is ambiguous, say so plainly rather than guessing at intent
you don't have evidence for.
`.trim();

export async function interpretStatus(officialStatusRaw: string): Promise<Output> {
  const result = await generateStructured({
    schema: StatusInterpretationSchema.omit({ submissionId: true, source: true }),
    system: SYSTEM_PROMPT,
    prompt: `Official status: ${officialStatusRaw}`,
  });
  return result;
}
