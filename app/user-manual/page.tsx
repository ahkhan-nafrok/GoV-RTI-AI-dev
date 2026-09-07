import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import { MODE_CLASSES } from "@/components/ui";

const sections = [
  ["Start with your problem", "Describe the situation and the information you want to understand; avoid personal identifiers."],
  ["RTI vs grievance", "The system checks whether RTI is appropriate before it generates a request."],
  ["Finding information", "It turns the problem into specific information needs rather than a demand for action."],
  ["Authority recommendation", "The recommendation is limited to a curated Central Government dataset and can be uncertain."],
  ["Building the request", "The system drafts questions for records, dates, status, and correspondence."],
  ["Request quality check", "Shared deterministic and AI checks identify structural or semantic issues."],
  ["Submission hand-off", "Demo submissions are simulated. Actual transactions happen on RTI Online."],
  ["Understanding status", "Official status is shown separately from the AI explanation."],
  ["Understanding responses", "The response analyzer compares each question with the official response cautiously."],
  ["Next actions", "Guidance suggests what to consider, without determining legal outcomes."],
] as const;

export default function UserManualPage() {
  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "User manual" }]} />
      <PageHeader title="How RTI Guidance works">
        <p>This is a concise guide to our application—not a reproduction of government documentation.</p>
      </PageHeader>
      <ol className="mt-8 grid gap-3">
        {sections.map(([title, text], index) => (
          <li
            key={title}
            className={`rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 ${MODE_CLASSES.surfaceShadow}`}
          >
            <span className="text-sm font-bold text-[color:var(--color-accent-blue)]">{index + 1}</span>
            <h2 className="mt-1 font-semibold text-[color:var(--color-ink)]">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-[color:var(--color-ink-soft)]">{text}</p>
          </li>
        ))}
      </ol>
    </AppShell>
  );
}