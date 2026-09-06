import { redirect } from "next/navigation";
import { AppShell, Breadcrumbs } from "@/components/site-shell";
import { getSession } from "@/lib/auth/session";
import { listFilingsForCitizen } from "@/lib/services/appealLookupService";
import { AppealGateClient } from "@/components/official/appeal-gate-client";

/**
 * SHELL SWAP: OfficialSiteShell -> AppShell. JudgeSkipButton no longer
 * comes from the shell's nav (that shell is retired) — it's now
 * rendered inside AppealGateClient itself, next to the "Signed in as"
 * eyebrow. See that file's header for why it belongs there and not in
 * AppShell's global header.
 *
 * Logic unchanged: real login session, citizen's own past filings
 * fetched server-side and offered as a pick-list, manual entry
 * server-verified against submissions.citizenId.
 */
export default async function SubmitFirstAppealGate() {
  const session = await getSession();
  if (!session) {
    redirect(`/login?returnTo=${encodeURIComponent("/submit-first-appeal")}`);
  }

  const filings = await listFilingsForCitizen(session.citizenId);

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "First Appeal" }]} />
      <AppealGateClient
        citizenName={session.name}
        filings={filings.map((f) => ({
          submissionId: f.submissionId,
          registrationNumber: f.registrationNumber,
          authorityName: f.authorityName,
          submittedAt: f.submittedAt.toISOString(),
        }))}
      />
    </AppShell>
  );
}
