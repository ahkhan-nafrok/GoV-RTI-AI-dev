"use client";
import { useMemo, useState } from "react";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import { MODE_CLASSES } from "@/components/ui";

const entries = [
  ["Before filing", "What does this application do?", "It helps you understand, formulate, check, and interpret a Central Government RTI journey. It does not replace RTI Online."],
  ["Is RTI appropriate?", "Can RTI resolve my complaint?", "RTI seeks recorded information. A request for a service, action, or grievance resolution may need a different official channel."],
  ["Choosing an authority", "Will the AI invent an authority?", "No. Recommendations are limited to the project's curated authority dataset. If no match is confident, the app says so."],
  ["Writing the request", "What makes a request clearer?", "Ask for identifiable records, dates, status, orders, or correspondence rather than opinions or fresh explanations."],
  ["Submission", "Does this application file my RTI?", "No. Any demo submission is clearly labelled simulated. RTI Online remains the official transaction system."],
  ["Status", "Is the explanation the official status?", "No. The official status is retained separately; AI text is an explanation only."],
  ["Response", "Does a missing answer prove a violation?", "No. The analysis uses cautious language such as 'appears unanswered' and is not a legal conclusion."],
  ["First Appeal", "Can this application submit an appeal?", "No. It helps you prepare and directs you to the applicable official process."],
  ["Payment", "Can I pay here?", "No payment is collected here. Payment reconciliation belongs to the official RTI process."],
  ["General RTI Online questions", "Does this cover State Government RTI?", "No. This project is limited to the Central Government RTI Online scope."],
] as const;

export default function FaqPage() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => entries.filter((entry) => entry.join(" ").toLowerCase().includes(query.toLowerCase())),
    [query],
  );

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "FAQ" }]} />
      <PageHeader title="Frequently asked questions">
        <p>Plain-language answers about this guidance application and the Central Government RTI lifecycle.</p>
      </PageHeader>

      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search questions"
        className="mt-8 w-full max-w-xl rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-3 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
      />

      <div className="mt-5 grid gap-3">
        {filtered.map(([category, question, answer]) => (
          <details
            key={question}
            className={`rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 ${MODE_CLASSES.surfaceShadow}`}
          >
            <summary className="cursor-pointer font-semibold text-[color:var(--color-ink)]">
              {question}
              <span className="ml-3 text-xs font-normal text-[color:var(--color-accent-blue)]">{category}</span>
            </summary>
            <p className="mt-3 text-sm leading-6 text-[color:var(--color-ink-soft)]">{answer}</p>
          </details>
        ))}
      </div>
    </AppShell>
  );
}