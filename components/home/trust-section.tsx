import { IconDocument, IconLandmark, IconLock, IconScale, IconShield } from "./icons";

const trustItems = [
  {
    icon: IconShield,
    title: "Accurate Guidance",
    text: "Based on RTI Act, 2005 and government rules.",
    tone: "bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]",
  },
  {
    icon: IconLandmark,
    title: "Relevant Authority",
    text: "Helps identify the correct public authority.",
    tone: "bg-[color:var(--color-saffron-soft)] text-[color:var(--color-saffron)]",
  },
  {
    icon: IconDocument,
    title: "Better Requests",
    text: "Guides you to ask clear and targeted questions.",
    tone: "bg-[color:var(--color-accent-blue-soft)] text-[color:var(--color-accent-blue)]",
  },
  {
    icon: IconLock,
    title: "Your Privacy",
    text: "We do not store personal data or share it.",
    tone: "bg-[color:var(--color-ashoka-soft)] text-[color:var(--color-ashoka)]",
  },
  {
    icon: IconScale,
    title: "Independent",
    text: "We are not a government website or representative.",
    tone: "bg-[color:var(--color-accent-blue-soft)] text-[color:var(--color-accent-blue)]",
  },
] as const;

export function TrustSection() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
      <h2 className="max-w-xs text-2xl font-bold leading-tight text-[color:var(--color-ink)] sm:text-3xl">
        Guidance you can trust.
      </h2>
      <span className="tricolor-rule mt-2" />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {trustItems.map(({ icon: Icon, title, text, tone }) => (
          <div
            key={title}
            className="rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5"
          >
            <span className={`grid size-10 place-items-center rounded-full ${tone}`}>
              <Icon className="size-5" />
            </span>
            <h3 className="mt-3 font-semibold text-[color:var(--color-ink)]">{title}</h3>
            <p className="mt-1 text-sm leading-6 text-[color:var(--color-ink-soft)]">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function DisclaimerBanner() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-14 sm:px-8">
      <div className="flex items-start gap-3 rounded-2xl border border-[color:var(--color-ashoka)]/20 bg-[color:var(--color-ashoka-soft)] p-5 text-sm leading-6 text-[color:var(--color-ink)]">
        <IconShield className="mt-0.5 size-5 shrink-0 text-[color:var(--color-ashoka)]" />
        <p>
          RTI Saathi is a guidance platform. We do not file RTI applications on your behalf and are not affiliated
          with any government department.
        </p>
      </div>
    </section>
  );
}