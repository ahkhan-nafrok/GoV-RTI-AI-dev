import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import { MODE_CLASSES } from "@/components/ui";

export default function ContactPage() {
  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
      <PageHeader title="Help and contact">
        <p>
          RTI Guidance is a hackathon demonstration product. It can explain this experience, but it cannot access
          or resolve official RTI cases.
        </p>
      </PageHeader>
      <section
        className={`mt-8 max-w-2xl rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 ${MODE_CLASSES.surfaceShadow}`}
      >
        <h2 className="font-semibold text-[color:var(--color-ink)]">Need help with an official application?</h2>
        <p className="mt-2 text-sm leading-6 text-[color:var(--color-ink-soft)]">
          Use the relevant official RTI Online help and process resources. We do not publish or invent government
          contact details here.
        </p>

        <a
          href="https://rtionline.gov.in/"
          target="_blank"
          rel="noreferrer"
          className="gradient-cta-btn interactive-lift mt-5 inline-block rounded-full px-5 py-2.5 text-sm font-semibold text-white no-underline transition-colors"
        >
          Visit RTI Online
        </a>
      </section>
    </AppShell>
  );
}