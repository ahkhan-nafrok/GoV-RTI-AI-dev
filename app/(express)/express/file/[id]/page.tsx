// app/(express)/express/file/[id]/page.tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getExpressDraft, ExpressNotFoundError } from "@/lib/services/expressService";
import { getAuthorityById } from "@/lib/authorities/search";
import { getDocumentChecklist } from "@/lib/content/document-checklists";
import { ExpressSiteShell } from "@/components/express/ExpressSiteShell";
import { ExpressFileFormClient } from "@/components/express/ExpressFileFormClient";

export default async function ExpressFileEntry({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await getSession();
  if (!session) {
    redirect(`/login?returnTo=${encodeURIComponent(`/express/file/${id}`)}`);
  }

  let draft;
  try {
    draft = await getExpressDraft(id);
  } catch (error) {
    if (error instanceof ExpressNotFoundError) {
      return (
        <ExpressSiteShell stage="file" citizenName={session.name}>
          <p className="text-sm text-slate-600">We couldn&apos;t find that draft. Start a new one from Express.</p>
        </ExpressSiteShell>
      );
    }
    throw error;
  }

  if (draft.stage === "draft") redirect(`/express/draft/${id}`);
  if (draft.stage === "submitted") redirect(`/express/confirmation/${id}`);

  const authority = getAuthorityById(draft.authorityId);
  const checklist = getDocumentChecklist(draft.authorityId);

  return (
    <ExpressSiteShell stage="file" citizenName={session.name}>
      <ExpressFileFormClient
        draftId={id}
        authorityName={authority?.name ?? draft.authorityId}
        checklist={checklist}
        initialName={draft.applicantName ?? ""}
        initialAddress={draft.applicantAddress ?? ""}
        citizenName={session.name}
      />
    </ExpressSiteShell>
  );
}