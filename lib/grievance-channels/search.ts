/**
 * Deterministic resolution only — no AI call here. The model's job
 * (in lib/ai/suitability.ts) is to pick a category id from the fixed
 * list in channels.ts. This file just looks that id up.
 *
 * getChannelByCategory NEVER returns undefined — an unmatched or
 * missing category always resolves to the general_grievance fallback,
 * so the UI can never receive a value it doesn't know how to render.
 * This is the code-level guarantee that closes the dead end: whatever
 * the model returns (or fails to return), the citizen always lands on
 * a real channel.
 */

import { grievanceChannels, type GrievanceChannel } from "./channels";

export function getChannelByCategory(category: string | null | undefined): GrievanceChannel {
  const match = grievanceChannels.find((c) => c.category === category);
  return match ?? getFallbackChannel();
}

export function getFallbackChannel(): GrievanceChannel {
  const fallback = grievanceChannels.find((c) => c.id === "general_grievance");
  if (!fallback) {
    // This can only happen if channels.ts itself is edited incorrectly —
    // fail loudly in development rather than silently returning undefined.
    throw new Error("general_grievance channel is missing from the curated dataset.");
  }
  return fallback;
}