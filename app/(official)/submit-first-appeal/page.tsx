import { redirect } from "next/navigation";
import { OfficialSiteShell } from "@/components/official/site-shell";
import { getSession } from "@/lib/auth/session";
import { listFilingsForCitizen } from "@/lib/services/appealLookupService";
import { AppealGateClient } from "@/components/official/appeal-gate-client";

/**
 * REWRITTEN. Previously accepted ANY typed registration number + email
 * + fake captcha with zero verification — this is the confirmed
 * "Official's reg-no gate upgrade" feature that was planned but never
 * built. Now:
 *   1. Requires a real login session, same pattern as /file-rti.
 *   2. The citizen's own past filings are fetched server-side and
 *      offered as a pick-list, so they don't have to retype a
 *      registration number from memory.
 *   3. Manual entry still works; POST /api/appeal/verify checks it
 *      server-side against submissions.citizenId.
 *
 * JudgeSkipButton (components/official/site-shell.tsx) is unaffected —
 * it pushes straight to /submit-first-appeal/form and never routes
 * through this page.
 */
export default async function SubmitFirstAppealGate() {
  const session = await getSession();
  if (!session) {
    redirect(`/login?returnTo=${encodeURIComponent("/submit-first-appeal")}`);
  }

  const filings = await listFilingsForCitizen(session.citizenId);

  return (
    <OfficialSiteShell>
      <AppealGateClient
        citizenName={session.name}
        filings={filings.map((f) => ({
          submissionId: f.submissionId,
          registrationNumber: f.registrationNumber,
          authorityName: f.authorityName,
          submittedAt: f.submittedAt.toISOString(),
        }))}
      />
    </OfficialSiteShell>
  );
}