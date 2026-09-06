// app/(express)/express/file/[id]/page.tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getExpressDraft, ExpressNotFoundError } from "@/lib/services/expressService";
import { getAuthorityById } from "@/lib/authorities/search";
import { getDocumentChecklist } from "@/lib/content/document-checklists";
import { AppShell, Breadcrumbs } from "@/components/site-shell";
import { ExpressStageIndicator } from "@/components/express/ExpressStageIndicator";
import { ExpressFileFormClient } from "@/components/express/ExpressFileFormClient";

/**
 * SHELL SWAP: ExpressSiteShell -> AppShell + ExpressStageIndicator.
 * citizenName is no longer passed to the shell (AppShell's own
 * AuthControl already shows "Signed in as X" globally) — it's still
 * passed to ExpressFileFormClient, which shows its own inline eyebrow,
 * matching Official's file-rti-form-client.tsx pattern. Logic
 * unchanged.
 */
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
        <AppShell>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Express", href: "/express" }, { label: "Applicant" }]} />
          <ExpressStageIndicator stage="file" />
          <p className="text-sm text-[color:var(--color-ink-soft)]">We couldn&apos;t find that draft. Start a new one from Express.</p>
        </AppShell>
      );
    }
    throw error;
  }

  if (draft.stage === "draft") redirect(`/express/draft/${id}`);
  if (draft.stage === "submitted") redirect(`/express/confirmation/${id}`);

  const authority = getAuthorityById(draft.authorityId);
  const checklist = getDocumentChecklist(draft.authorityId);

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Express", href: "/express" }, { label: "Applicant" }]} />
      <ExpressStageIndicator stage="file" />
      <ExpressFileFormClient
        draftId={id}
        authorityName={authority?.name ?? draft.authorityId}
        checklist={checklist}
        initialName={draft.applicantName ?? ""}
        initialAddress={draft.applicantAddress ?? ""}
        citizenName={session.name}
      />
    </AppShell>
  );
}
