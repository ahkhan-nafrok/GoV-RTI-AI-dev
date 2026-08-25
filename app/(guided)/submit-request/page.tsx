import { GuidedJourney } from "@/components/guided/GuidedJourney";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";

export default function SubmitRequestPage() {
  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Submit request" }]} />
      <PageHeader eyebrow="Guided RTI" title="Build a clearer RTI request">
        <p>We'll help you understand what information you need, find the right office, and put together a clear request.</p>
      </PageHeader>
      <GuidedJourney />
    </AppShell>
  );
}