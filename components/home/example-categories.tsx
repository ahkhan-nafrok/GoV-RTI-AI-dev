import Link from "next/link";
import {
  IconArrow,
  IconEducation,
  IconOther,
  IconPension,
  IconPublicServices,
  IconRoad,
  IconSparkle,
  IconWater,
} from "./icons";

const categories = [
  {
    icon: IconRoad,
    title: "Roads & Infrastructure",
    example: "How much money was spent on road repairs in my area?",
    tone: "saffron",
  },
  {
    icon: IconPension,
    title: "Pension & Benefits",
    example: "Why is my pension application still pending?",
    tone: "ashoka",
  },
  {
    icon: IconEducation,
    title: "Education",
    example: "How much funding did my local school receive last year?",
    tone: "blue",
  },
  {
    icon: IconWater,
    title: "Water & Sanitation",
    example: "Who is responsible for water supply in my locality?",
    tone: "saffron",
  },
  {
    icon: IconPublicServices,
    title: "Public Services",
    example: "How can I get records of birth/death registrations?",
    tone: "ashoka",
  },
  {
    icon: IconOther,
    title: "Other Issues",
    example: "I have another issue not listed here.",
    tone: "blue",
  },
] as const;

const toneClasses = {
  saffron: "bg-[color:var(--color-saffron-soft)] text-[color:var(--color-saffron)]",
  ashoka: "bg-[color:var(--color-ashoka-soft)] text-[color:var(--color-ashoka)]",
  blue: "bg-[color:var(--color-accent-blue-soft)] text-[color:var(--color-accent-blue)]",
};

export function ExampleCategories() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
      <p className="flex items-center justify-center gap-2 text-center text-sm font-semibold text-[color:var(--color-navy)]">
        <IconSparkle className="size-4 text-[color:var(--color-saffron)]" />
        Not sure what to ask? Try an example
      </p>

      <div className="mt-6 -mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {categories.map(({ icon: Icon, title, example, tone }) => (
          <Link
            key={title}
            href="/submit-request"
            className="group flex w-[78%] shrink-0 snap-start flex-col rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 transition-colors hover:border-[color:var(--color-navy)] sm:w-auto"
          >
            <span className={`grid size-10 place-items-center rounded-full ${toneClasses[tone]}`}>
              <Icon className="size-5" />
            </span>
            <h3 className="mt-3 font-semibold text-[color:var(--color-ink)]">{title}</h3>
            <p className="mt-1 flex-1 text-sm leading-6 text-[color:var(--color-ink-soft)]">&ldquo;{example}&rdquo;</p>
            <IconArrow className="mt-3 size-4 text-[color:var(--color-ink-faint)] transition-transform group-hover:translate-x-1 group-hover:text-[color:var(--color-navy)]" />
          </Link>
        ))}
      </div>
    </section>
  );
}