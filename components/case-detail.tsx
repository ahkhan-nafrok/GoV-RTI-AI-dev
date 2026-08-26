import Link from "next/link";
import { AIInterpretationCard, AIRecommendationCard, OfficialSourceCard, StatusBadge, ErrorState } from "@/components/ui";
import { ResponseSubmitForm } from "@/components/response-submit-form";
import { getCaseDetailBySubmissionId, computeDeadlineInfo } from "@/lib/services/caseLookupService";
import { getAuthorityById } from "@/lib/authorities/search";
import { STATUS_LABELS } from "@/lib/content/status-labels";

/**
 * REWRITTEN. Previously fully static — hardcoded passport-scenario
 * content rendered identically for every case regardless of `id`.
 * Now an async Server Component reading the real case via
 * getCaseDetailBySubmissionId(). Safe as async JSX here because every
 * caller (app/cases/[id]/**) is already an async Server Component with
 * no "use client" in the chain — none of them await CaseDetail
 * themselves, they just place it as JSX, which Next's App Router
 * already supports for async components rendered this way.
 *
 * FIX (AUDIT.md §4): the "no response has been recorded" branch below
 * previously just displayed a static message — there was no way for a
 * citizen to actually submit their real response for analysis anywhere
 * in the app. It now renders <ResponseSubmitForm>, which POSTs to the
 * already-fully-built /api/guided/analyze-response pipeline. This was
 * a UI gap only — lib/services/responseService.ts's
 * processOfficialResponse() needed no changes.
 */
export async function CaseDetail({
  id,
  focus,
}: {
  id: string;
  focus?: "status" | "response" | "next-action";
}) {
  const record = await getCaseDetailBySubmissionId(id);

  if (!record) {
    return <ErrorState>We couldn&apos;t find a case with id &quot;{id}&quot;.</ErrorState>;
  }

  const authority = getAuthorityById(record.authorityId);
  const deadline = computeDeadlineInfo(record.submittedAt);
  const isOverdueNoResponse = !record.officialResponse && deadline.isOverdue;
  const statusKey = isOverdueNoResponse
    ? "no_response_overdue"
    : record.latestStatus?.officialStatus ?? "submitted";

  return (
    <div className="grid gap-5 lg:grid-cols-[0.72fr_1.28fr]">
      <aside className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-semibold text-slate-500">CASE</p>
        <h2 className="mt-1 text-lg font-bold">{record.registrationNumber}</h2>
        <div className="mt-4">
          <StatusBadge status={STATUS_LABELS[statusKey] ?? statusKey} />
        </div>
        <nav className="mt-6 grid gap-2 text-sm">
          {[
            ["Overview", `/cases/${id}`],
            ["Status", `/cases/${id}/status`],
            ["Response", `/cases/${id}/response`],
            ["Next action", `/cases/${id}/next-action`],
          ].map(([label, href]) => (
            <Link key={href} href={href} className="rounded px-2 py-1.5 hover:bg-slate-100">
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="space-y-5">
        {!focus && (
          <>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold">Authority</h2>
              <p className="mt-2 text-sm text-slate-700">{authority?.name ?? record.authorityId}</p>
              <h3 className="mt-5 font-semibold">Request questions</h3>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-slate-700">
                {record.questions.map((q) => (
                  <li key={q.id}>{q.text}</li>
                ))}
              </ol>
            </section>
            {record.cachedInterpretation && (
              <AIInterpretationCard>
                <p>{record.cachedInterpretation.explanation}</p>
              </AIInterpretationCard>
            )}
          </>
        )}

        {(focus === "status" || !focus) && (
          <OfficialSourceCard>
            <p className="font-semibold">OFFICIAL STATUS</p>
            <p className="mt-2">
              {record.latestStatus?.officialStatusRaw ??
                "Application registered and forwarded to the Public Authority."}
            </p>
            {!record.officialResponse && (
              <p className="mt-2 text-slate-500">
                {deadline.isOverdue
                  ? `${Math.abs(deadline.daysRemaining)} days past the 30-day reply deadline.`
                  : `${deadline.daysElapsed} of 30 days elapsed — ${deadline.daysRemaining} days remaining.`}
              </p>
            )}
          </OfficialSourceCard>
        )}

        {focus === "response" && record.officialResponse && (
          <>
            <OfficialSourceCard>
              <p className="font-semibold">OFFICIAL RESPONSE</p>
              <p className="mt-2">{record.officialResponse.rawText}</p>
            </OfficialSourceCard>
            {record.cachedAnalysis && (
              <AIInterpretationCard>
                <p className="font-semibold text-slate-900">Question by question</p>
                <ul className="mt-2 list-disc space-y-2 pl-5">
                  {record.cachedAnalysis.perQuestion.map((item) => (
                    <li key={item.questionId}>
                      <strong>{item.outcome.replaceAll("_", " ")}:</strong> {item.explanation}
                    </li>
                  ))}
                </ul>
                <p className="mt-3">{record.cachedAnalysis.overallAssessment}</p>
              </AIInterpretationCard>
            )}
          </>
        )}
        {focus === "response" && !record.officialResponse && (
          <ResponseSubmitForm submissionId={record.submissionId} questions={record.questions} />
        )}

        {focus === "next-action" && record.cachedNextAction && (
          <AIRecommendationCard>
            <p>{record.cachedNextAction.explanation}</p>
          </AIRecommendationCard>
        )}
        {focus === "next-action" && !record.cachedNextAction && (
          <OfficialSourceCard>
            <p>No next-action guidance available yet — a response hasn&apos;t been analyzed for this case.</p>
          </OfficialSourceCard>
        )}
      </div>
    </div>
  );
}