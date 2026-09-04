/**
 * Static, deterministic document checklist shown on Guided's read-only
 * Handoff recap ("you may want to have these ready"). Deliberately NOT
 * an AI call — this sits right before the citizen commits to filing,
 * and a slow/failed model call here is the worst possible place for one.
 *
 * Keyed by lib/authorities/authorities.ts id — every id in that file
 * must have an entry here (see the DEV-only completeness check at the
 * bottom of this file).
 *
 * ⚠ FIRST-PASS DRAFT — reasonable defaults, not verified against each
 * authority's actual RTI intake requirements. Review before demo.
 */

export const documentChecklists: Record<string, string[]> = {
  "passport-seva-moea": [
    "Passport application reference number (ARN)",
    "Date of application submission",
    "Any acknowledgement email or SMS received",
  ],
  epfo: [
    "PF account/UAN number",
    "Claim ID or acknowledgement number, if received",
    "Date the claim was submitted",
  ],
  // FIX (N3): was "cbse-scholarship", which doesn't exist in
  // lib/authorities/authorities.ts — the real id for the Ministry of
  // Education's Scholarship Division is "education-scholarships".
  "education-scholarships": [
    "Scholarship application ID",
    "Academic year the scholarship was applied for",
    "Bank account details used for disbursal, if relevant to your ask",
  ],
  "income-tax-dept": [
    "PAN (do not type it into any free-text field — only used to route your request)",
    "Assessment year",
    "Acknowledgement number of the filed return",
  ],
  irctc: [
    "PNR number of the affected booking",
    "Transaction ID, if a refund is involved",
    "Date of travel or booking",
  ],
  "railways-general": [
    "Train number and date of journey, if relevant",
    "Any prior complaint or reference number",
  ],
  uidai: [
    "Aadhaar enrolment ID (EID), not the Aadhaar number itself",
    "Date of enrolment or update request",
  ],
  "dopt-general": [
    "Any reference or file number you already have",
    "Approximate date of the event or decision you're asking about",
  ],
};

export function getDocumentChecklist(authorityId: string): string[] {
  return (
    documentChecklists[authorityId] ?? [
      "Any reference or acknowledgement number related to your matter",
      "Approximate date of the event you're asking about",
    ]
  );
}