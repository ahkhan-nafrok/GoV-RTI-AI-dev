import { IconQuestion, IconShield, IconLandmark, IconDraft, IconCard, IconCheck } from "./icons";
import { MODE_CLASSES } from "@/components/ui";

/**
 * REDESIGN: dark navy banner treatment (matches reference), 6 steps
 * mapped 1:1 onto the real product flow — Intake, Suitability check,
 * Authority pick, Draft/File, Pay, Submit & Track — not decorative
 * copy. --color-navy already resolves correctly dark in both Light
 * and Rich, so no new tokens needed for the banner itself.
 * --color-flag-saffron (added for the hero tricolor bar) is reused
 * for the numbered badges — a deliberate small flag-accent touch, not
 * a literal flag stripe.
 */

const steps = [
  { icon: IconQuestion, label: "Describe", text: "Tell us what you want to know, in your own words." },
  { icon: IconShield, label: "We Check", text: "We check if RTI is the right tool, the right office, and whether it's already public." },
  { icon: IconLandmark, label: "Choose Office", text: "We help you pick the right government office to ask." },
  { icon: IconDraft, label: "Draft", text: "We help you draft a clear, specific RTI request." },
  { icon: IconCard, label: "Pay", text: "Pay the ₹10 fee — free if you're BPL." },
  { icon: IconCheck, label: "Submit", text: "Get your reference number and track status." },
] as const;

export function HowItWorks() {
  return (
    <section className="relative overflow-hidden bg-[color:var(--color-navy)] py-14 text-white">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">How it works</h2>

        <ol className="mt-10 grid gap-x-2 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">
          {steps.map(({ icon: Icon, label, text }, index) => (
            <li key={label} className="relative flex flex-col items-center text-center">
              {index < steps.length - 1 && (
                <span
                  aria-hidden
                  className="absolute left-[calc(50%+2.25rem)] top-7 hidden h-px w-[calc(100%-4.5rem)] border-t border-dashed border-white/30 lg:block"
                />
              )}
              <span
                className={`interactive-lift relative grid size-14 place-items-center rounded-full bg-white text-[color:var(--color-navy)] ${MODE_CLASSES.surfaceShadow}`}
              >
                <Icon className="size-6" />
                <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-[color:var(--color-flag-saffron)] text-[10px] font-bold text-white">
                  {index + 1}
                </span>
              </span>
              <h3 className="mt-3 font-semibold">{label}</h3>
              <p className="mt-1 max-w-[13rem] text-sm leading-6 text-white/75">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}