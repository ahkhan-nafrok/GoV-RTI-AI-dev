"use client";

import { useState } from "react";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import {
  AIInterpretationCard,
  AIRecommendationCard,
  OfficialSourceCard,
  EmptyState,
  ErrorState,
  StatusBadge,
} from "@/components/ui";
import { IconLandmark, IconSparkle } from "@/components/home/icons";

/**
 * MOCKUP-ONLY VERSION — hackathon build.
 *
 * No fetch(), no /api/case-status, no DB, no live AI call. Every one
 * of the 10 demo cases below is a fully pre-written static object.
 * Clicking a card just looks it up in DEMO_CASES and renders it —
 * instant, no network, nothing to break.
 *
 * If you need a real backend-driven version later, restore the fetch
 * to /api/case-status (see git history / the previous page.tsx) —
 * that route and its DB reads still work fine and are untouched.
 * This file only replaces the page component.
 */

type QuestionAssessment = { questionId: string; outcome: string; explanation: string };

type CaseResult = {
  regNo: string;
  label: string;
  authorityName: string;
  questions: { id: string; text: string }[];
  officialStatus: string;
  officialStatusRaw: string;
  deadline: { daysElapsed: number; daysRemaining: number; isOverdue: boolean };
  deemedRefusal?: boolean;
  aiExplanation?: { explanation: string; whatToDoNow: string };
  response?: {
    rawText: string;
    analysis: { perQuestion: QuestionAssessment[]; overallAssessment: string };
    nextAction: { explanation: string };
  };
};

const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  under_process: "Under process",
  transferred: "Transferred",
  response_received: "Response received",
  rejected: "Information denied",
  no_response_overdue: "No response — overdue",
};

const DEMO_CASES: CaseResult[] = [
  {
    regNo: "DOPTR/E/2026/10101",
    label: "Passport status — just filed",
    authorityName: "Passport Seva, Ministry of External Affairs",
    questions: [
      { id: "q1", text: "Provide the current status of my passport application." },
      { id: "q2", text: "Provide the date on which police verification, if required, was initiated." },
    ],
    officialStatus: "submitted",
    officialStatusRaw: "Application registered and forwarded to the Public Authority.",
    deadline: { daysElapsed: 2, daysRemaining: 28, isOverdue: false },
  },
  {
    regNo: "DOPTR/E/2026/10102",
    label: "PF withdrawal — still in process",
    authorityName: "Employees' Provident Fund Organisation",
    questions: [
      { id: "q1", text: "Provide the current processing status of my PF withdrawal claim." },
      { id: "q2", text: "Provide the recorded reason for any delay in processing, if such a record exists." },
    ],
    officialStatus: "under_process",
    officialStatusRaw: "APPLICATION UNDER PROCESS AT CPIO",
    deadline: { daysElapsed: 12, daysRemaining: 18, isOverdue: false },
    aiExplanation: {
      explanation:
        "Your request has been received by the office and is being actively worked on by the officer responsible for it. This is a normal, expected state at this point in the process.",
      whatToDoNow:
        "No action is needed from you right now. If this status hasn't changed by day 30, the request is treated as a deemed refusal and you can file a First Appeal.",
    },
  },
  {
    regNo: "DOPTR/E/2026/10103",
    label: "Railway records — transferred",
    authorityName: "Ministry of Railways (General)",
    questions: [
      { id: "q1", text: "Provide records of scheduled vs. actual departure times for the specified train over the last quarter." },
      { id: "q2", text: "Provide the recorded reasons logged for delays on this route, if any." },
    ],
    officialStatus: "transferred",
    officialStatusRaw: "REQUEST TRANSFERRED TO OTHER PUBLIC AUTHORITY",
    deadline: { daysElapsed: 6, daysRemaining: 24, isOverdue: false },
    aiExplanation: {
      explanation:
        "The authority you filed with has decided the records you're asking for are actually held by a different public authority, and has forwarded your request there under Section 6(3) of the RTI Act.",
      whatToDoNow:
        "The 30-day clock restarts from the date of transfer, not your original filing date. You should receive a transfer notice with the new authority's details — keep it for reference.",
    },
  },
  {
    regNo: "DOPTR/E/2026/10104",
    label: "Scholarship delay — fully answered",
    authorityName: "CBSE Scholarship Division",
    questions: [
      { id: "q1", text: "Provide the current status of my scholarship application." },
      { id: "q2", text: "Provide the date on which the application was approved or rejected." },
      { id: "q3", text: "Provide the recorded reason for any delay or withholding, if such a record exists." },
    ],
    officialStatus: "response_received",
    officialStatusRaw: "REPLY GIVEN BY CPIO",
    deadline: { daysElapsed: 22, daysRemaining: 8, isOverdue: false },
    response: {
      rawText:
        "1) The application was approved on 14 July 2026. 2) Disbursal is scheduled for the next batch cycle, expected by 30 August 2026. 3) The delay was due to pending bank account verification, which was completed on 10 July 2026.",
      analysis: {
        perQuestion: [
          { questionId: "q1", outcome: "answered", explanation: "The current status (approved) is stated directly." },
          { questionId: "q2", outcome: "answered", explanation: "The approval date is given as 14 July 2026." },
          { questionId: "q3", outcome: "answered", explanation: "The delay is attributed to pending bank verification, with a completion date." },
        ],
        overallAssessment: "All three questions were answered directly and specifically, with dates. This response fully addresses the request.",
      },
      nextAction: {
        explanation: "No further action needed on this request. If the disbursal date passes without payment, that would be a separate, new matter to raise directly with the authority.",
      },
    },
  },
  {
    regNo: "DOPTR/E/2026/10105",
    label: "Income tax refund — partially answered",
    authorityName: "Income Tax Department",
    questions: [
      { id: "q1", text: "Provide the current status of my filed income tax refund." },
      { id: "q2", text: "Provide the date on which the return was processed, if processed." },
      { id: "q3", text: "Provide copies of any correspondence relating to the delay in refund." },
    ],
    officialStatus: "response_received",
    officialStatusRaw: "REPLY GIVEN BY CPIO",
    deadline: { daysElapsed: 27, daysRemaining: 3, isOverdue: false },
    response: {
      rawText:
        "The return was processed on 2 June 2026 and the refund status shows as approved. No further information is available regarding the exact date of credit, as this is handled by a separate disbursal system.",
      analysis: {
        perQuestion: [
          { questionId: "q1", outcome: "answered", explanation: "Status is given as approved." },
          { questionId: "q2", outcome: "answered", explanation: "Processing date is given as 2 June 2026." },
          { questionId: "q3", outcome: "appears_unanswered", explanation: "No correspondence was provided or addressed — the response only mentions that credit timing is handled elsewhere." },
        ],
        overallAssessment: "Two of three questions are answered specifically. The third — correspondence about the delay — appears unaddressed rather than explicitly declined.",
      },
      nextAction: {
        explanation: "Consider a follow-up RTI specifically for the correspondence in question 3, or a First Appeal if you believe it was deliberately omitted rather than simply not held.",
      },
    },
  },
  {
    regNo: "DOPTR/E/2026/10106",
    label: "Aadhaar update — information denied",
    authorityName: "Unique Identification Authority of India",
    questions: [
      { id: "q1", text: "Provide the current status of my Aadhaar update request." },
      { id: "q2", text: "Provide the identity and contact details of the operator who processed the update." },
    ],
    officialStatus: "rejected",
    officialStatusRaw: "INFORMATION DENIED",
    deadline: { daysElapsed: 25, daysRemaining: 5, isOverdue: false },
    response: {
      rawText:
        "The status of the update request cannot be shared in this format. The operator's personal details sought under point 2 are exempt from disclosure under Section 8(1)(j) of the RTI Act, as they constitute personal information with no relationship to any public activity or interest.",
      analysis: {
        perQuestion: [
          { questionId: "q1", outcome: "appears_unanswered", explanation: "No status was actually given, only a statement that it \"cannot be shared in this format.\"" },
          { questionId: "q2", outcome: "denied", explanation: "Explicitly denied citing Section 8(1)(j), a recognized personal-privacy exemption." },
        ],
        overallAssessment: "One question is formally denied under a valid-sounding exemption; the other is not really answered, just deflected with a vague format objection.",
      },
      nextAction: {
        explanation: "Question 2's denial is a standard, often-upheld exemption and hard to contest. Question 1 deserves a First Appeal — \"cannot be shared in this format\" is not a recognized ground for withholding a status update.",
      },
    },
  },
  {
    regNo: "DOPTR/E/2026/10107",
    label: "General grievance — wrong authority",
    authorityName: "DoPT (General)",
    questions: [
      { id: "q1", text: "Provide records of the complaint filed and its current disposal status." },
      { id: "q2", text: "Provide the name of the department responsible for resolving this matter." },
    ],
    officialStatus: "response_received",
    officialStatusRaw: "REPLY GIVEN BY CPIO",
    deadline: { daysElapsed: 24, daysRemaining: 6, isOverdue: false },
    response: {
      rawText:
        "This office does not hold the records sought. The matter described appears to fall under a different department; this office is not in a position to confirm which one without further details.",
      analysis: {
        perQuestion: [
          { questionId: "q1", outcome: "appears_unanswered", explanation: "The office states it doesn't hold the records, without confirming whether they exist elsewhere." },
          { questionId: "q2", outcome: "appears_unanswered", explanation: "The office declines to name a responsible department." },
        ],
        overallAssessment: "Neither question is really answered. This response is closer to \"wrong desk, try elsewhere\" than a genuine reply, and the authority didn't transfer the request under Section 6(3) as it likely should have.",
      },
      nextAction: {
        explanation: "This is a reasonable case for a First Appeal — the authority appears to have had an obligation to transfer the request rather than simply decline to help.",
      },
    },
  },
  {
    regNo: "DOPTR/E/2026/10108",
    label: "Train refund — no reply (overdue)",
    authorityName: "IRCTC",
    questions: [
      { id: "q1", text: "Provide the current status of my ticket cancellation refund." },
      { id: "q2", text: "Provide the transaction record showing the refund initiation, if any." },
    ],
    officialStatus: "no_response_overdue",
    officialStatusRaw: "No reply was received from the Public Authority within the prescribed period.",
    deadline: { daysElapsed: 38, daysRemaining: -8, isOverdue: true },
    deemedRefusal: true,
  },
  {
    regNo: "DOPTR/E/2026/10109",
    label: "PF withdrawal (BPL) — quickly answered",
    authorityName: "Employees' Provident Fund Organisation",
    questions: [
      { id: "q1", text: "Provide the current status of my PF withdrawal claim." },
      { id: "q2", text: "Provide the expected date of disbursal, if determined." },
    ],
    officialStatus: "response_received",
    officialStatusRaw: "REPLY GIVEN BY CPIO",
    deadline: { daysElapsed: 6, daysRemaining: 24, isOverdue: false },
    response: {
      rawText:
        "The claim has been approved and disbursal is scheduled within 5 working days from the date of this reply. No further action is required from your end at this time.",
      analysis: {
        perQuestion: [
          { questionId: "q1", outcome: "answered", explanation: "Status is clearly stated as approved." },
          { questionId: "q2", outcome: "answered", explanation: "A concrete disbursal window (5 working days) is given." },
        ],
        overallAssessment: "Both questions are answered directly and quickly — a clean, complete response.",
      },
      nextAction: {
        explanation: "No action needed. If disbursal doesn't happen within the stated window, that's a new, separate matter to raise with the authority.",
      },
    },
  },
  {
    regNo: "DOPTR/E/2026/10110",
    label: "Scholarship — denied (commercial confidence)",
    authorityName: "CBSE Scholarship Division",
    questions: [
      { id: "q1", text: "Provide the name and payment details of the vendor handling scholarship disbursal." },
      { id: "q2", text: "Provide the contract terms governing disbursal timelines." },
    ],
    officialStatus: "rejected",
    officialStatusRaw: "INFORMATION DENIED",
    deadline: { daysElapsed: 20, daysRemaining: 10, isOverdue: false },
    response: {
      rawText:
        "The vendor payment and contract details sought are exempt from disclosure under Section 8(1)(d) of the RTI Act, as they constitute commercial confidence information, the disclosure of which would harm the competitive position of a third party.",
      analysis: {
        perQuestion: [
          { questionId: "q1", outcome: "denied", explanation: "Denied under the Section 8(1)(d) commercial-confidence exemption." },
          { questionId: "q2", outcome: "denied", explanation: "Same exemption applied to the contract terms." },
        ],
        overallAssessment: "Both questions are formally denied under a specific, named exemption rather than ignored — a legitimate-looking use of Section 8(1)(d), though it can still be contested if you believe public interest outweighs it.",
      },
      nextAction: {
        explanation: "You can argue in a First Appeal that public interest in scholarship disbursal transparency outweighs the vendor's commercial confidentiality, per the proviso to Section 8(1)(d) — but this is a harder appeal to win than a straightforward non-response.",
      },
    },
  },
];

function DeadlineBar({ deadline }: { deadline: CaseResult["deadline"] }) {
  const pct = Math.min(100, Math.round((deadline.daysElapsed / 30) * 100));
  return (
    <div className="mt-3">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-border-warm)]">
        <div
          className={`h-full rounded-full ${deadline.isOverdue ? "bg-[color:var(--color-error)]" : "bg-[color:var(--color-navy)]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1.5 text-xs font-medium text-[color:var(--color-ink-faint)]">
        {deadline.isOverdue
          ? `${Math.abs(deadline.daysRemaining)} days past the 30-day reply deadline`
          : `${deadline.daysElapsed} of 30 days elapsed — ${deadline.daysRemaining} days remaining`}
      </p>
    </div>
  );
}

export default function ViewStatusPage() {
  const [regNo, setRegNo] = useState("");
  const [result, setResult] = useState<CaseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  function lookup(value: string) {
    setSearched(true);
    setError(null);
    const match = DEMO_CASES.find((c) => c.regNo.toLowerCase() === value.trim().toLowerCase());
    if (!match) {
      setResult(null);
      setError("We couldn't find a demo case with that registration number. Try one of the demo cases below.");
      return;
    }
    setResult(match);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (regNo.trim()) lookup(regNo.trim());
  }

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "View status" }]} />
      <PageHeader title="Check an RTI application status">
        <p>
          Enter a registration number, or pick a demo case below. Official status and AI interpretation are always
          shown separately. (Hackathon build — all 10 cases below are pre-written mock data, nothing here is a live
          lookup.)
        </p>
      </PageHeader>

      <form
        onSubmit={handleSubmit}
        className="mt-8 max-w-2xl rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 shadow-sm"
      >
        <label htmlFor="regNo" className="text-sm font-semibold text-[color:var(--color-ink)]">
          Registration number
        </label>
        <input
          id="regNo"
          value={regNo}
          onChange={(e) => setRegNo(e.target.value)}
          placeholder="e.g. DOPTR/E/2026/10104"
          className="mt-2 w-full rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-3 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
        />
        <button
          type="submit"
          className="mt-4 rounded-full bg-[color:var(--color-navy)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)]"
        >
          Check status
        </button>
      </form>

      <div className="mt-8 max-w-2xl">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-[color:var(--color-navy)]">
          <IconSparkle className="size-4 text-[color:var(--color-saffron)]" />
          Or try a demo case
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {DEMO_CASES.map((c) => (
            <button
              key={c.regNo}
              type="button"
              onClick={() => {
                setRegNo(c.regNo);
                lookup(c.regNo);
              }}
              className="rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-3.5 text-left text-sm transition-colors hover:border-[color:var(--color-navy)] hover:bg-[color:var(--color-navy-soft)]"
            >
              <p className="font-mono-num text-xs text-[color:var(--color-ink-faint)]">{c.regNo}</p>
              <p className="mt-1 text-[color:var(--color-ink)]">{c.label}</p>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-6 max-w-3xl">
          <ErrorState>{error}</ErrorState>
        </div>
      )}

      {!result && !error && !searched && (
        <div className="mt-6 max-w-3xl">
          <EmptyState title="No status displayed yet">Enter or pick a registration number to view its status.</EmptyState>
        </div>
      )}

      {result && (
        <div className="mt-8 grid max-w-3xl gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
                <IconLandmark className="size-5" />
              </span>
              <div>
                <p className="font-mono-num text-xs text-[color:var(--color-ink-faint)]">{result.regNo}</p>
                <p className="mt-0.5 font-semibold text-[color:var(--color-ink)]">{result.authorityName}</p>
              </div>
            </div>
            <StatusBadge status={STATUS_LABELS[result.officialStatus] ?? result.officialStatus} />
          </div>

          <OfficialSourceCard>
            <p className="font-semibold text-[color:var(--color-ink)]">{result.officialStatusRaw}</p>
            {!result.response && <DeadlineBar deadline={result.deadline} />}
          </OfficialSourceCard>

          {result.deemedRefusal && (
            <AIRecommendationCard>
              <p className="font-semibold text-[color:var(--color-ink)]">No reply within the statutory deadline</p>
              <p className="mt-1">
                Under Section 7(2) of the RTI Act, this counts as a deemed refusal. You&apos;re entitled to file a
                First Appeal now, free of charge, citing the lack of response.
              </p>
            </AIRecommendationCard>
          )}

          {result.aiExplanation && (
            <AIInterpretationCard>
              <p>{result.aiExplanation.explanation}</p>
              <p className="mt-2">{result.aiExplanation.whatToDoNow}</p>
            </AIInterpretationCard>
          )}

          {result.response && (
            <>
              <OfficialSourceCard>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-ink-faint)]">
                  Official response
                </p>
                <p className="mt-2">{result.response.rawText}</p>
              </OfficialSourceCard>

              <AIInterpretationCard>
                <p className="font-semibold text-[color:var(--color-ink)]">Question by question</p>
                <ul className="mt-2 list-disc space-y-2 pl-5">
                  {result.response.analysis.perQuestion.map((item) => (
                    <li key={item.questionId}>
                      <strong>{item.outcome.replaceAll("_", " ")}:</strong> {item.explanation}
                    </li>
                  ))}
                </ul>
                <p className="mt-3">{result.response.analysis.overallAssessment}</p>
              </AIInterpretationCard>

              <AIRecommendationCard>
                <p className="font-semibold text-[color:var(--color-ink)]">What to do next</p>
                <p className="mt-1">{result.response.nextAction.explanation}</p>
              </AIRecommendationCard>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}