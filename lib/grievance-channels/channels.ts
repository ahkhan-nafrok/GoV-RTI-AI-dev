/**
 * Curated grievance-channel dataset.
 *
 * Same discipline as lib/authorities/authorities.ts: this is application
 * data, not model output. The AI (Call 1 — suitability) selects a
 * `category` id from this fixed list; it never invents a destination.
 * See lib/validation/schema.ts GrievanceCategory enum, which is built
 * from these ids, and lib/grievance-channels/search.ts for the
 * deterministic (non-AI) resolution step.
 *
 * This is what closes the "RTI isn't the right tool" dead end — instead
 * of ending the journey, the citizen is redirected to a real channel
 * that can actually act on their problem.
 */

export type GrievanceChannel = {
  id: string;
  category: string;
  /** Citizen-facing short name for the situation, not the government scheme name. */
  label: string;
  /** 1-2 plain sentences: what this channel is for and why it fits better than RTI. */
  description: string;
  /** Concrete instruction — what to actually do, not just a department name. */
  whereToGo: string;
  url?: string;
};

export const grievanceChannels: GrievanceChannel[] = [
  {
    id: "scholarship_delay",
    category: "scholarship_delay",
    label: "Scholarship or education benefit not received",
    description:
      "For a delayed or unpaid scholarship under a central scheme, the National Scholarship Portal has a grievance tracker tied directly to your application — it can act on your case, not just explain it.",
    whereToGo: "Log in to the National Scholarship Portal and use the Grievance tab against your application ID.",
    url: "https://scholarships.gov.in/",
  },
  {
    id: "passport_delay",
    category: "passport_delay",
    label: "Passport application delay",
    description:
      "Passport Seva has its own grievance and escalation channel built specifically for tracking issues like this — separate from, and faster than, an RTI request.",
    whereToGo: "Use the Grievance option inside the Passport Seva portal against your application reference number.",
    url: "https://passportindia.gov.in/",
  },
  {
    id: "pension_grievance",
    category: "pension_grievance",
    label: "Pension not credited or delayed",
    description:
      "Pension disbursal issues can be filed directly on CPGRAMS, the government's central grievance redressal system, which routes pension complaints to the right department automatically.",
    whereToGo: "File on the CPGRAMS portal, citing your PPO number.",
    // FIX (AUDIT.md §2.3): the previous URL here — "https://cpenGrams.gov.in/"
    // — is not a resolvable domain (wrong casing, wrong TLD structure; a
    // dedicated "CPENGRAMS" pension portal at that address doesn't exist).
    // general_grievance below already pointed at the real, correct
    // CPGRAMS URL — pension complaints route through the same portal, so
    // this now points at the same verified URL instead of a dead link.
    // If you have a real, verified pension-specific sub-URL, swap it in —
    // this is a safe, working fallback, not a permanent answer.
    url: "https://pgportal.gov.in/",
  },
  {
    id: "ration_card",
    category: "ration_card",
    label: "Ration card or PDS issue",
    description:
      "Public distribution system complaints are handled fastest by your state's food and civil supplies grievance cell.",
    whereToGo: "Contact your state's Food, Civil Supplies & Consumer Affairs helpline or portal.",
  },
  {
    id: "municipal_service",
    category: "municipal_service",
    label: "Local civic issue — roads, water, sanitation",
    description:
      "Civic service problems are resolved faster through your municipal corporation's own grievance system than through a central RTI request.",
    whereToGo: "Use your city's municipal corporation grievance app, portal, or helpline.",
  },
  {
    id: "police_complaint",
    category: "police_complaint",
    label: "Police action or inaction",
    description:
      "If you need action on a police matter, a formal complaint to the police or your state's police grievance cell is the direct route — RTI can only get you records, not action.",
    whereToGo: "File through your state police citizen portal, or approach the Superintendent of Police / DCP office directly.",
  },
  {
    id: "consumer_complaint",
    category: "consumer_complaint",
    label: "Dispute with a company or service provider",
    description:
      "Disputes with a business or service provider go through the National Consumer Helpline, which can pursue resolution directly — RTI only applies to government authorities.",
    whereToGo: "File at the National Consumer Helpline — call 1915 or use the online portal.",
    url: "https://consumerhelpline.gov.in/",
  },
  {
    id: "general_grievance",
    category: "general_grievance",
    label: "General grievance against a central government office",
    description:
      "For a grievance against a central government office that doesn't fit a specific category, CPGRAMS is the government's central grievance redressal system and routes automatically to the right department.",
    whereToGo: "File your grievance directly on the CPGRAMS portal — no need to know which department to pick.",
    url: "https://pgportal.gov.in/",
  },
];