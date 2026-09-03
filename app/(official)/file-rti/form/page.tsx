import { redirect } from "next/navigation";
import { OfficialSiteShell } from "@/components/official/site-shell";
import { EmptyState } from "@/components/ui";
import { getSession } from "@/lib/auth/session";
import { getFilingContext, FileRtiNotFoundError } from "@/lib/services/fileRtiService";
import { FileRtiFormClient } from "@/components/official/file-rti-form-client";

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
        <OfficialSiteShell>
          <EmptyState title="We couldn't find that request">{error.message}</EmptyState>
        </OfficialSiteShell>
      );
    }
    throw error;
  }

  return (
    <OfficialSiteShell>
      <FileRtiFormClient journeyId={journeyId} citizenName={session.name} />
    </OfficialSiteShell>
  );
}