/**
 * Run with: npx tsx scripts/seed-demo-cases.ts
 *
 * Seeds 10 synthetic, fully-formed cases shared by View Status and
 * View History — covering every StatusCode value and every
 * response-analysis outcome, so both pages have real variety instead
 * of one hardcoded example. Uses fixed ids (not nanoid) so re-running
 * this script is safe: existing rows for the same ids are deleted
 * first, then reinserted.
 *
 * submittedAt is computed as (now - N days) at SEED TIME, not a fixed
 * calendar date — so "day 12 of 30" stays accurate no matter when a
 * judge actually runs the demo, without needing to reseed daily.
 *
 * AI CACHING: for any scenario with a status or a response, the
 * relevant AI output (plain-language status explanation, per-question
 * analysis, recommended next action) is generated ONCE here and
 * stored in statusEvents.interpretationJson / officialResponses.
 * {analysisJson,nextActionJson} — columns that already existed in the
 * schema but were previously always written as null. View History's
 * list page reads these cached values and never calls a model itself;
 * only View Status's single-case lookup route computes them live
 * (case-status route uses live calls deliberately, since it's a
 * one-at-a-time page, not a 10-row list).
 *
 * TABLE BOOTSTRAP: delegates to lib/db/ensure-schema.ts's ensureSchema()
 * instead of hand-rolling its own CREATE TABLE block. FIX: the old
 * inline version here only knew the pre-Round-2 shape (no `citizens`
 * table, no `submissions.citizen_id`, express_journeys missing six
 * columns) and silently drifted from schema.ts, which broke both
 * seeding and the live app (login, Express filing, /file-rti submit
 * all write to columns that physically didn't exist in local.db). See
 * ensure-schema.ts's header for the full story.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { journeys, submissions, statusEvents, officialResponses } from "@/lib/db/schema";
import type { RequestQuestion, StatusCode } from "@/lib/validation/schema";
import { interpretStatus } from "@/lib/ai/statusInterpreter";
import { analyzeResponse } from "@/lib/ai/responseAnalyzer";
import { recommendNextAction } from "@/lib/ai/nextAction";

function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}

function q(id: string, text: string): RequestQuestion {
  return {
    id,
    text,
    seeksRecordedInformation: true,
    preservesUserIntent: true,
    source: "ai_recommendation",
  };
}

type Scenario = {
  id: string;
  regNo: string;
  authorityId: string;
  rawProblem: string;
  questions: RequestQuestion[];
  submittedDaysAgo: number;
  status?: { code: StatusCode; raw: string; daysAgo: number };
  response?: { text: string; daysAgo: number };
};

const SCENARIOS: Scenario[] = [
  {
    id: "01",
    regNo: "DOPTR/E/2026/10101",
    authorityId: "passport-seva-moea",
    rawProblem: "I applied for my passport 2 days ago and want to know its current status.",
    questions: [
      q("q1", "Provide the current status of my passport application."),
      q("q2", "Provide the date on which police verification, if required, was initiated."),
    ],
    submittedDaysAgo: 2,
  },
  {
    id: "02",
    regNo: "DOPTR/E/2026/10102",
    authorityId: "epfo",
    rawProblem: "My PF withdrawal claim has not been processed and I want to know why.",
    questions: [
      q("q1", "Provide the current processing status of my PF withdrawal claim."),
      q("q2", "Provide the recorded reason for any delay in processing, if such a record exists."),
    ],
    submittedDaysAgo: 12,
    status: { code: "under_process", raw: "APPLICATION UNDER PROCESS AT CPIO", daysAgo: 4 },
  },
  {
    id: "03",
    regNo: "DOPTR/E/2026/10103",
    authorityId: "railways-general",
    rawProblem: "I want records about a recurring delay on a specific train route.",
    questions: [
      q("q1", "Provide records of scheduled vs. actual departure times for the specified train over the last quarter."),
      q("q2", "Provide the recorded reasons logged for delays on this route, if any."),
    ],
    submittedDaysAgo: 6,
    status: { code: "transferred", raw: "REQUEST TRANSFERRED TO OTHER PUBLIC AUTHORITY", daysAgo: 3 },
  },
  {
    id: "04",
    regNo: "DOPTR/E/2026/10104",
    // FIX (N3): was "cbse-scholarship", which doesn't exist in
    // lib/authorities/authorities.ts. The real id for this scenario
    // (Ministry of Education scholarship disbursal) is
    // "education-scholarships".
    authorityId: "education-scholarships",
    rawProblem: "My scholarship has not been paid and I want to understand why.",
    questions: [
      q("q1", "Provide the current status of my scholarship application."),
      q("q2", "Provide the date on which the application was approved or rejected."),
      q("q3", "Provide the recorded reason for any delay or withholding, if such a record exists."),
    ],
    submittedDaysAgo: 22,
    status: { code: "response_received", raw: "REPLY GIVEN BY CPIO", daysAgo: 1 },
    response: {
      daysAgo: 1,
      text:
        "1) The application was approved on 14 July 2026. 2) Disbursal is scheduled for the next batch cycle, " +
        "expected by 30 August 2026. 3) The delay was due to pending bank account verification, which was " +
        "completed on 10 July 2026.",
    },
  },
  {
    id: "05",
    regNo: "DOPTR/E/2026/10105",
    authorityId: "income-tax-dept",
    rawProblem: "My income tax refund is delayed and I want to know the status.",
    questions: [
      q("q1", "Provide the current status of my filed income tax refund."),
      q("q2", "Provide the date on which the return was processed, if processed."),
      q("q3", "Provide copies of any correspondence relating to the delay in refund."),
    ],
    submittedDaysAgo: 27,
    status: { code: "response_received", raw: "REPLY GIVEN BY CPIO", daysAgo: 2 },
    response: {
      daysAgo: 2,
      text:
        "The return was processed on 2 June 2026 and the refund status shows as approved. No further information " +
        "is available regarding the exact date of credit, as this is handled by a separate disbursal system.",
    },
  },
  {
    id: "06",
    regNo: "DOPTR/E/2026/10106",
    authorityId: "uidai",
    rawProblem: "My Aadhaar address update request is stuck and I want records about it.",
    questions: [
      q("q1", "Provide the current status of my Aadhaar update request."),
      q("q2", "Provide the identity and contact details of the operator who processed the update."),
    ],
    submittedDaysAgo: 25,
    status: { code: "rejected", raw: "INFORMATION DENIED", daysAgo: 3 },
    response: {
      daysAgo: 3,
      text:
        "The status of the update request cannot be shared in this format. The operator's personal details " +
        "sought under point 2 are exempt from disclosure under Section 8(1)(j) of the RTI Act, as they constitute " +
        "personal information with no relationship to any public activity or interest.",
    },
  },
  {
    id: "07",
    regNo: "DOPTR/E/2026/10107",
    authorityId: "dopt-general",
    rawProblem: "I have a general grievance about a delayed government service and want records about it.",
    questions: [
      q("q1", "Provide records of the complaint filed and its current disposal status."),
      q("q2", "Provide the name of the department responsible for resolving this matter."),
    ],
    submittedDaysAgo: 24,
    status: { code: "response_received", raw: "REPLY GIVEN BY CPIO", daysAgo: 4 },
    response: {
      daysAgo: 4,
      text:
        "This office does not hold the records sought. The matter described appears to fall under a different " +
        "department; this office is not in a position to confirm which one without further details.",
    },
  },
  {
    id: "08",
    regNo: "DOPTR/E/2026/10108",
    authorityId: "irctc",
    rawProblem: "My train ticket refund was never processed and no one has responded.",
    questions: [
      q("q1", "Provide the current status of my ticket cancellation refund."),
      q("q2", "Provide the transaction record showing the refund initiation, if any."),
    ],
    submittedDaysAgo: 38,
  },
  {
    id: "09",
    regNo: "DOPTR/E/2026/10109",
    authorityId: "epfo",
    rawProblem: "My PF withdrawal is delayed. I am a BPL applicant and this request was filed fee-exempt.",
    questions: [
      q("q1", "Provide the current status of my PF withdrawal claim."),
      q("q2", "Provide the expected date of disbursal, if determined."),
    ],
    submittedDaysAgo: 6,
    status: { code: "response_received", raw: "REPLY GIVEN BY CPIO", daysAgo: 1 },
    response: {
      daysAgo: 1,
      text:
        "The claim has been approved and disbursal is scheduled within 5 working days from the date of this " +
        "reply. No further action is required from your end at this time.",
    },
  },
  {
    id: "10",
    regNo: "DOPTR/E/2026/10110",
    // FIX (N3): same phantom id as scenario 04 — corrected.
    authorityId: "education-scholarships",
    rawProblem: "I want details of the vendor payment process for a scholarship disbursal delay.",
    questions: [
      q("q1", "Provide the name and payment details of the vendor handling scholarship disbursal."),
      q("q2", "Provide the contract terms governing disbursal timelines."),
    ],
    submittedDaysAgo: 20,
    status: { code: "rejected", raw: "INFORMATION DENIED", daysAgo: 2 },
    response: {
      daysAgo: 2,
      text:
        "The vendor payment and contract details sought are exempt from disclosure under Section 8(1)(d) of the " +
        "RTI Act, as they constitute commercial confidence information, the disclosure of which would harm the " +
        "competitive position of a third party.",
    },
  },
];

async function main() {
  await ensureSchema();
  console.log("Schema ensured.\n");

  for (const s of SCENARIOS) {
    const journeyId = `demo-journey-${s.id}`;
    const submissionId = `demo-submission-${s.id}`;
    const statusId = `demo-status-${s.id}`;
    const responseId = `demo-response-${s.id}`;

    await db.delete(officialResponses).where(eq(officialResponses.submissionId, submissionId));
    await db.delete(statusEvents).where(eq(statusEvents.submissionId, submissionId));
    await db.delete(submissions).where(eq(submissions.id, submissionId));
    await db.delete(journeys).where(eq(journeys.id, journeyId));

    const now = new Date();
    await db.insert(journeys).values({
      id: journeyId,
      rawProblem: s.rawProblem,
      suitabilityJson: JSON.stringify({
        verdict: "rti_appropriate",
        reasoningSummary: "This is a demo-seeded case for View Status / View History.",
        informationNeeds: s.questions.map((q) => q.text),
        grievanceCategory: null,
      }),
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(submissions).values({
      id: submissionId,
      journeyId,
      authorityId: s.authorityId,
      questionsJson: JSON.stringify(s.questions),
      registrationNumber: s.regNo,
      simulated: true,
      submittedAt: daysAgo(s.submittedDaysAgo),
    });

    let interpretationJson: string | null = null;
    if (s.status && !s.response) {
      const interpretation = await interpretStatus(s.status.raw);
      interpretationJson = JSON.stringify(interpretation);
    }

    if (s.status) {
      await db.insert(statusEvents).values({
        id: statusId,
        submissionId,
        officialStatus: s.status.code,
        officialStatusRaw: s.status.raw,
        interpretationJson,
        occurredAt: daysAgo(s.status.daysAgo),
      });
    }

    let analysisJson: string | null = null;
    let nextActionJson: string | null = null;
    if (s.response) {
      const analysis = await analyzeResponse({ questions: s.questions, responseText: s.response.text });
      const analysisWithMeta = { ...analysis, submissionId, source: "ai_interpretation" as const };
      const nextAction = await recommendNextAction(analysisWithMeta);
      analysisJson = JSON.stringify(analysisWithMeta);
      nextActionJson = JSON.stringify({ ...nextAction, submissionId, source: "ai_recommendation" as const });

      await db.insert(officialResponses).values({
        id: responseId,
        submissionId,
        rawText: s.response.text,
        analysisJson,
        nextActionJson,
        receivedAt: daysAgo(s.response.daysAgo),
      });
    }

    console.log(`Seeded ${s.regNo} (${s.id})${s.response ? " + cached AI analysis" : s.status ? " + cached AI interpretation" : ""}`);
  }

  console.log("\nDone. 10 demo cases seeded, AI outputs cached for View History.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});