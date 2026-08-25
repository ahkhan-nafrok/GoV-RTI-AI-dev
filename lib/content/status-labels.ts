/**
 * Shared citizen-facing labels for StatusCode values. Used by both
 * View Status and View History — deliberately kept out of
 * lib/content/guided-copy.ts, which is scoped to the Guided journey
 * route family only (see that file's own header). This is a small,
 * separate concern: two non-Guided pages that both render the same
 * enum and need to agree on wording.
 */
export const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  under_process: "Under process",
  transferred: "Transferred",
  response_received: "Response received",
  rejected: "Information denied",
  no_response_overdue: "No response — overdue",
};