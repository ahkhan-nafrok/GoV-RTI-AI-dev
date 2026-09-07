import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import { MODE_CLASSES } from "@/components/ui";

const sections = [
  ["Disclaimer", "This application provides citizen guidance and does not replace the official RTI Online portal."],
  ["Privacy and demo data", "Use synthetic/demo information only. Do not enter names, contact details, account data, or government identifiers."],
  ["AI interpretation", "AI-generated explanations and recommendations are not official government information and are not legal advice."],
  ["Official sources", "Official status and response data must remain distinct and recoverable from AI interpretation."],
  ["Scope", "This product supports Central Government RTI guidance only. It does not cover State Government RTI systems."],
  ["No legal guarantee", "The product does not determine legal outcomes, deadlines, appeal eligibility, or guaranteed success."],
] as const;

export default function PoliciesPage() {
  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Policies" }]} />
      <PageHeader title="Policies and disclaimers">
        <p>Clear boundaries for a trustworthy Central Government RTI guidance experience.</p>
      </PageHeader>
      <div className="mt-8 grid gap-3">
        {sections.map(([title, text]) => (
          <section
            key={title}
            className={`rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 ${MODE_CLASSES.surfaceShadow}`}
          >
            <h2 className="font-semibold text-[color:var(--color-ink)]">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-[color:var(--color-ink-soft)]">{text}</p>
          </section>
        ))}
      </div>
    </AppShell>
  );
}