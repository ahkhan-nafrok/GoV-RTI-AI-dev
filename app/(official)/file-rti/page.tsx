import Link from "next/link";
import { redirect } from "next/navigation";
import { OfficialSiteShell } from "@/components/official/site-shell";
import { OfficialSourceCard, EmptyState } from "@/components/ui";
import { getSession } from "@/lib/auth/session";
import { getFilingContext, FileRtiNotFoundError } from "@/lib/services/fileRtiService";
import { getDocumentChecklist } from "@/lib/content/document-checklists";
import { IconShield } from "@/components/home/icons";
import { FileRtiGuidelinesModal } from "@/components/official/file-rti-guidelines-modal";

/**
 * Real session gate, not just a UI nicety — getSession() runs
 * server-side here. No session, no recap: redirect straight to
 * /login?returnTo=this exact URL, so the citizen lands right back here
 * (still carrying journeyId) once they've picked a persona or gone
 * through the DigiLocker mock.
 *
 * The actual write-time gate is /api/file-rti/submit, which re-checks
 * the session independently — this page's redirect is a UX
 * convenience, not the only enforcement point.
 *
 * ADDED: <FileRtiGuidelinesModal /> — a one-time (per login session)
 * guidelines overlay, scoped to this route only. It's a client
 * component mounted as a child here; this page itself stays an async
 * Server Component, no "use client" needed on this file.
 */
export default async function FileRtiEntry({
  searchParams,
}: {
  searchParams: Promise<{ journeyId?: string }>;
}) {
  const { journeyId } = await searchParams;

  if (!journeyId) {
    return (
      <OfficialSiteShell>
        <EmptyState title="No request to file">
          Start from Guided or Express so we know what you're filing.
        </EmptyState>
      </OfficialSiteShell>
    );
  }

  const session = await getSession();
  if (!session) {
    redirect(`/login?returnTo=${encodeURIComponent(`/file-rti?journeyId=${journeyId}`)}`);
  }

  let context;
  try {
    context = await getFilingContext(journeyId);
  } catch (error) {
    if (error instanceof FileRtiNotFoundError) {
      return (
        <OfficialSiteShell>
          <EmptyState title="We couldn't find that request">
            Go back and pick an office before filing — {error.message}
          </EmptyState>
        </OfficialSiteShell>
      );
    }
    throw error;
  }

  const checklist = getDocumentChecklist(context.authorityId);

  return (
    <OfficialSiteShell>
      <FileRtiGuidelinesModal />

      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconShield className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
            Signed in as {session.name}
          </p>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">
            File your RTI application
          </h2>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <OfficialSourceCard>
          <p className="font-semibold text-[color:var(--color-ink)]">Your concern</p>
          <p className="mt-1">{context.rawProblem}</p>
        </OfficialSourceCard>

        <OfficialSourceCard>
          <p className="font-semibold text-[color:var(--color-ink)]">Filing with</p>
          <p className="mt-1">{context.authorityName}</p>
        </OfficialSourceCard>

        <OfficialSourceCard>
          <p className="font-semibold text-[color:var(--color-ink)]">You may want to have ready</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            {checklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </OfficialSourceCard>
      </div>

      <div className="mt-6 flex justify-center">
        <Link
          href={`/file-rti/form?journeyId=${encodeURIComponent(journeyId)}`}
          className="rounded-full bg-[color:var(--color-navy)] px-6 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[color:var(--color-navy-hover)]"
        >
          Continue to application
        </Link>
      </div>
    </OfficialSiteShell>
  );
}