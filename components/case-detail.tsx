import Link from "next/link";
import { AIInterpretationCard, AIRecommendationCard, OfficialSourceCard, StatusBadge, ErrorState, MODE_CLASSES } from "@/components/ui";
import { ResponseSubmitForm } from "@/components/response-submit-form";
import { getCaseDetailBySubmissionId, computeDeadlineInfo } from "@/lib/services/caseLookupService";
import { getAuthorityById } from "@/lib/authorities/search";
import { STATUS_LABELS } from "@/lib/content/status-labels";

/**
 * CSS-VAR MIGRATION (CODEBASE_AUDIT_AND_MIGRATION_PLAN.md §4/§8, step 5):
 * this file previously used raw Tailwind slate classes
 * (border-slate-200, bg-white, text-slate-500/700/900,
 * hover:bg-slate-100) instead of the shared --color-* tokens, which
 * meant it was invisible to the Light/Rich mode system — no shadow
 * gating, no theming, nothing. Every color utility below is now a
 * shared token, matching every other card in the app.
 *
 * MODE_CLASSES.surfaceShadow (components/ui.tsx) is added to the two
 * card-like containers here (the case nav aside, and the Authority/
 * Request-questions section) so they pick up the same Rich-only
 * elevation / flat-in-Light treatment every OfficialSourceCard/
 * AIInterpretationCard/AIRecommendationCard already has. No logic
 * changed anywhere in this file — same async Server Component, same
 * getCaseDetailBySubmissionId() call, same focus-branch rendering.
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
      <aside
        className={`rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 ${MODE_CLASSES.surfaceShadow}`}
      >
        <p className="text-sm font-semibold text-[color:var(--color-ink-faint)]">CASE</p>
        <h2 className="mt-1 text-lg font-bold text-[color:var(--color-ink)]">{record.registrationNumber}</h2>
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
            <Link
              key={href}
              href={href}
              className="rounded px-2 py-1.5 text-[color:var(--color-ink-soft)] transition-colors hover:bg-[color:var(--color-navy-soft)] hover:text-[color:var(--color-navy)]"
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="space-y-5">
        {!focus && (
          <>
            <section
              className={`rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 ${MODE_CLASSES.surfaceShadow}`}
            >
              <h2 className="font-semibold text-[color:var(--color-ink)]">Authority</h2>
              <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">{authority?.name ?? record.authorityId}</p>
              <h3 className="mt-5 font-semibold text-[color:var(--color-ink)]">Request questions</h3>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-[color:var(--color-ink-soft)]">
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
            <p className="font-semibold text-[color:var(--color-ink)]">OFFICIAL STATUS</p>
            <p className="mt-2">
              {record.latestStatus?.officialStatusRaw ??
                "Application registered and forwarded to the Public Authority."}
            </p>
            {!record.officialResponse && (
              <p className="mt-2 text-[color:var(--color-ink-faint)]">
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
              <p className="font-semibold text-[color:var(--color-ink)]">OFFICIAL RESPONSE</p>
              <p className="mt-2">{record.officialResponse.rawText}</p>
            </OfficialSourceCard>
            {record.cachedAnalysis && (
              <AIInterpretationCard>
                <p className="font-semibold text-[color:var(--color-ink)]">Question by question</p>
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