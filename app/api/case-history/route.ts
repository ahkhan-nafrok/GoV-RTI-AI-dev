/**
 * GET /api/case-history
 *
 * FIX (real gap, not in AUDIT.md): this route previously had no
 * session check at all and called listAllCases() — every submission
 * in the entire database, from every citizen who's ever used the
 * demo, with zero identity boundary. Now requires a session (matching
 * /submit-first-appeal and /file-rti's login-gating) and reads only
 * this citizen's own filings plus the seeded demo cases via
 * listCasesForCitizen() — see lib/services/caseLookupService.ts's
 * header for the full reasoning.
 *
 * Deliberately does NOT call any lib/ai/* function: every summary
 * shown here was generated once at seed time and cached on
 * statusEvents.interpretationJson / officialResponses.{analysisJson,
 * nextActionJson} (see scripts/seed-demo-cases.ts). A list route
 * firing up to 10 live model calls per page load is the wrong shape —
 * unlike /api/case-status, which looks up exactly one case at a time
 * and can afford a live call. Only the deadline math here is computed
 * live, because it's cheap, deterministic, and needs to reflect "now."
 */

import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { listCasesForCitizen, computeDeadlineInfo } from "@/lib/services/caseLookupService";
import { getAuthorityById } from "@/lib/authorities/search";
import { checkRateLimit, getClientIp } from "@/lib/services/rateLimit";

export async function GET(req: Request) {
  const { allowed } = checkRateLimit(getClientIp(req.headers), "case-history");
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in to view your applications." }, { status: 401 });
  }

  const cases = await listCasesForCitizen(session.citizenId);

  const items = cases.map((c) => {
    const deadline = computeDeadlineInfo(c.submittedAt);
    const authority = getAuthorityById(c.authorityId);
    const isOverdueNoResponse = !c.hasResponse && deadline.isOverdue;

    // Priority for the one-line summary shown per row:
    // 1. Deterministic deemed-refusal text (overrides everything —
    //    this is a legal fact, not an AI judgment call)
    // 2. Cached per-question analysis summary (response received)
    // 3. Cached plain-language status explanation (open, no response)
    // 4. null (just submitted, nothing to summarize yet)
    const summary = isOverdueNoResponse
      ? "No reply received within the 30-day deadline. Eligible for a First Appeal."
      : (c.cachedAnalysis?.overallAssessment ?? c.cachedInterpretation?.explanation ?? null);

    return {
      submissionId: c.submissionId,
      registrationNumber: c.registrationNumber,
      authorityName: authority?.name ?? c.authorityId,
      submittedAt: c.submittedAt,
      officialStatus: isOverdueNoResponse ? "no_response_overdue" : (c.officialStatus ?? "submitted"),
      deadline,
      hasResponse: c.hasResponse,
      summary,
      nextAction: c.cachedNextAction?.explanation ?? null,
      isDemo: c.isDemo,
    };
  });

  return NextResponse.json({ items });
}