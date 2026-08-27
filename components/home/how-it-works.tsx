import { IconCheck, IconDraft, IconLandmark, IconMessage } from "./icons";

const steps = [
  {
    icon: IconMessage,
    label: "Describe your issue",
    text: "Tell us what information you are trying to obtain, in your own words.",
    tone: "bg-[color:var(--color-navy)] text-white",
  },
  {
    icon: IconLandmark,
    label: "We identify the authority",
    text: "We find the relevant public authority responsible for the information.",
    tone: "bg-[color:var(--color-saffron)] text-white",
  },
  {
    icon: IconDraft,
    label: "We help structure your request",
    text: "We draft key points and guide you on what to ask for in your RTI application.",
    tone: "bg-[color:var(--color-accent-blue)] text-white",
  },
  {
    icon: IconCheck,
    label: "Get your next steps",
    text: "You get clear instructions on how to file and what to expect next.",
    tone: "bg-[color:var(--color-ashoka)] text-white",
  },
] as const;

export function HowItWorks() {
  return (
    <section className="border-y border-[color:var(--color-border-warm)] bg-[color:var(--color-saffron-soft)]/30">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[color:var(--color-ink)] sm:text-3xl">How it works</h2>
          <span className="tricolor-rule mx-auto mt-2" />
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[color:var(--color-ink-soft)]">
            From your question to the right RTI route in 4 simple steps.
          </p>
        </div>

        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {steps.map(({ icon: Icon, label, text, tone }, index) => (
            <li key={label} className="relative flex flex-col items-center text-center">
              {index < steps.length - 1 && (
                <span
                  aria-hidden
                  className="absolute left-[calc(50%+2.25rem)] top-6 hidden h-px w-[calc(100%-4.5rem)] border-t border-dashed border-[color:var(--color-border-warm)] lg:block"
                />
              )}
              <span className={`relative z-10 grid size-12 place-items-center rounded-full text-xs font-bold ${tone}`}>
                <Icon className="size-5" />
              </span>
              <span className="mt-2 text-xs font-bold text-[color:var(--color-ink-faint)]">
                0{index + 1}
              </span>
              <h3 className="mt-1 font-semibold text-[color:var(--color-ink)]">{label}</h3>
              <p className="mt-1 max-w-[16rem] text-sm leading-6 text-[color:var(--color-ink-soft)]">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}