import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { ViewHistoryClient } from "@/components/view-history-client";

/**
 * FIX: this page previously had no session check at all — anyone
 * could load it, and the API it called returned every citizen's
 * filings unfiltered. Now redirects to login first, same pattern as
 * /file-rti and /submit-first-appeal. The actual list rendering moved
 * to components/view-history-client.tsx (a client component, for the
 * fetch/interactive state) since a session check needs an async
 * Server Component, and this file can't be both "use client" and
 * async in the way the old version was.
 */
export default async function ViewHistoryPage() {
  const session = await getSession();
  if (!session) {
    redirect(`/login?returnTo=${encodeURIComponent("/view-history")}`);
  }

  return <ViewHistoryClient citizenName={session.name} />;
}