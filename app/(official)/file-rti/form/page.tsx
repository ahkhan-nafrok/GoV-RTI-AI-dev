import { redirect } from "next/navigation";
import { AppShell, Breadcrumbs } from "@/components/site-shell";
import { EmptyState } from "@/components/ui";
import { getSession } from "@/lib/auth/session";
import { getFilingContext, FileRtiNotFoundError } from "@/lib/services/fileRtiService";
import { FileRtiFormClient } from "@/components/official/file-rti-form-client";

/** SHELL SWAP: OfficialSiteShell -> AppShell. Logic unchanged. */
export default async function FileRtiForm({
  searchParams,
}: {
  searchParams: Promise<{ journeyId?: string }>;
}) {
  const { journeyId } = await searchParams;
  if (!journeyId) redirect("/file-rti");

  const session = await getSession();
  if (!session) {
    redirect(`/login?returnTo=${encodeURIComponent(`/file-rti/form?journeyId=${journeyId}`)}`);
  }

  try {
    await getFilingContext(journeyId);
  } catch (error) {
    if (error instanceof FileRtiNotFoundError) {
      return (
        <AppShell>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "File RTI", href: "/file-rti" }, { label: "Application" }]} />
          <EmptyState title="We couldn't find that request">{error.message}</EmptyState>
        </AppShell>
      );
    }
    throw error;
  }

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "File RTI", href: "/file-rti" }, { label: "Application" }]} />
      <FileRtiFormClient journeyId={journeyId} citizenName={session.name} />
    </AppShell>
  );
}
