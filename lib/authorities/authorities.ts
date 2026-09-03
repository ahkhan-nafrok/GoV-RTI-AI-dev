/**
 * Curated Central Government authority dataset.
 *
 * THIS FILE IS THE HARD BOUNDARY on what the AI is allowed to recommend.
 * lib/ai/authorityMatcher.ts must select an `id` from this list — it must
 * never be given free rein to output a name string.
 *
 * ⚠ SEED DATA ONLY. There are currently ~8 entries below, enough to
 * exercise the pipeline end-to-end for one or two demo scenarios
 * (scholarship delay, passport status). Before the demo, expand this to
 * cover every scenario your demo video actually walks through — an
 * authority match that falls through to "no confident match" on your
 * own demo problem is the single most avoidable failure in judging.
 *
 * Type is Authority from lib/validation/schema.ts.
 *
 * Document checklists moved to lib/content/document-checklists.ts —
 * that is the only file HandoffStep.tsx and file-rti/page.tsx import
 * from. Do not re-add a checklist here; it was a dead duplicate.
 */

import type { Authority } from "@/lib/validation/schema";

export const authorities: Authority[] = [
  {
    id: "passport-seva-moea",
    name: "Passport Seva / Regional Passport Office",
    ministry: "Ministry of External Affairs",
    department: "Passport Seva Division",
    scope: "Passport application status, issuance delays, records and correspondence relating to passport applications.",
  },
  {
    id: "epfo",
    name: "Employees' Provident Fund Organisation (EPFO)",
    ministry: "Ministry of Labour and Employment",
    scope: "Provident fund account status, withdrawal/claim processing, employer contribution records.",
  },
  {
    id: "cbse-scholarship",
    name: "Ministry of Education — Scholarship Division",
    ministry: "Ministry of Education",
    department: "Department of School Education and Literacy",
    scope: "Central-sector scholarship sanction status, disbursal records, reasons for delay or withholding.",
  },
  {
    id: "income-tax-dept",
    name: "Income Tax Department (CPIO, jurisdictional office)",
    ministry: "Ministry of Finance",
    department: "Central Board of Direct Taxes",
    scope: "Refund status, assessment records, correspondence relating to a filed return.",
  },
  {
    id: "irctc",
    name: "Indian Railway Catering and Tourism Corporation (IRCTC)",
    ministry: "Ministry of Railways",
    scope: "Ticket booking/refund transaction records, service complaints logged through IRCTC systems.",
  },
  {
    id: "railways-general",
    name: "Ministry of Railways (Zonal Railway CPIO)",
    ministry: "Ministry of Railways",
    scope: "Train service records, infrastructure and safety information not specific to a single IRCTC transaction.",
  },
  {
    id: "uidai",
    name: "Unique Identification Authority of India (UIDAI)",
    ministry: "Ministry of Electronics and Information Technology",
    scope: "Aadhaar enrolment/update status and records — never the Aadhaar number itself, only process/status records.",
  },
  {
    id: "dopt-general",
    name: "Department of Personnel and Training (DoPT) — General Central Government",
    ministry: "Ministry of Personnel, Public Grievances and Pensions",
    scope: "Fallback for central government matters that don't map to a more specific curated authority above. Low-confidence default only.",
  },
];