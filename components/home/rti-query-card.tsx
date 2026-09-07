"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  IconArrow,
  IconMessage,
  IconSparkle,
  IconRoad,
  IconPension,
  IconEducation,
  IconWater,
  IconPublicServices,
  IconOther,
} from "./icons";
import { MODE_CLASSES } from "@/components/ui";

const MAX_LENGTH = 500;

const categories = [
  {
    icon: IconRoad,
    title: "Roads & Infrastructure",
    example: "How much money was spent on road repairs in my area?",
    tone: "bg-[color:var(--color-saffron-soft)] text-[color:var(--color-saffron)]",
  },
  {
    icon: IconPension,
    title: "Pension & Benefits",
    example: "Why is my pension application still pending?",
    tone: "bg-[color:var(--color-ashoka-soft)] text-[color:var(--color-ashoka)]",
  },
  {
    icon: IconEducation,
    title: "Education",
    example: "How much funding did my local school receive last year?",
    tone: "bg-[color:var(--color-accent-blue-soft)] text-[color:var(--color-accent-blue)]",
  },
  {
    icon: IconWater,
    title: "Water & Sanitation",
    example: "Who is responsible for water supply in my locality?",
    tone: "bg-[color:var(--color-saffron-soft)] text-[color:var(--color-saffron)]",
  },
  {
    icon: IconPublicServices,
    title: "Public Services",
    example: "How can I get records of birth/death registrations?",
    tone: "bg-[color:var(--color-ashoka-soft)] text-[color:var(--color-ashoka)]",
  },
  {
    icon: IconOther,
    title: "Other Issues",
    example: "I have another issue not listed here.",
    tone: "bg-[color:var(--color-accent-blue-soft)] text-[color:var(--color-accent-blue)]",
  },
] as const;

/**
 * REDESIGN (v2): reverted the side-by-side [1fr_300px] grid — the
 * fixed 300px column didn't shrink on mid-width desktop viewports and
 * overflowed past the card's rounded border/padding. Examples now sit
 * BELOW the textarea in a responsive grid (1 col mobile, 2 sm, 3 lg)
 * that's part of normal document flow, so the card's height/width
 * always wraps its content correctly at every breakpoint — nothing to
 * overflow. Same click-to-fill behavior as before.
 */
export function RtiQueryCard() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function pickExample(title: string, example: string) {
    setValue(example.slice(0, MAX_LENGTH));
    setSelected(title);
    textareaRef.current?.focus();
  }

  return (
    <div
      className={`rounded-[1.75rem] border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 sm:p-8 ${MODE_CLASSES.surfaceShadow}`}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconMessage className="size-5" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-[color:var(--color-ink)] sm:text-xl">
            What information are you looking for?
          </h2>
          <p className="mt-1 text-sm leading-6 text-[color:var(--color-ink-soft)]">
            Describe your issue in your own words, or pick an example below.
          </p>
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="rti-query" className="sr-only">
          Describe what information you&apos;re looking for
        </label>
        <textarea
          ref={textareaRef}
          id="rti-query"
          value={value}
          maxLength={MAX_LENGTH}
          onChange={(event) => {
            setValue(event.target.value);
            setSelected(null);
          }}
          rows={4}
          placeholder="Example: I want to know why the road in my area has not been repaired even though the work was approved last year…"
          className="w-full resize-y rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-4 text-sm leading-6 text-[color:var(--color-ink)] placeholder:text-[color:var(--color-ink-faint)] focus-visible:border-[color:var(--color-navy)]"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-[color:var(--color-ink-faint)]">
            {value.length} / {MAX_LENGTH}
          </span>
          <button
            type="button"
            onClick={() => router.push("/submit-request")}
            className="gradient-cta-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            Get RTI Guidance
            <IconArrow className="size-4" />
          </button>
        </div>
      </div>

      {/* Examples — below the box, same on desktop and mobile */}
      <div className="mt-6 border-t border-[color:var(--color-border-warm)] pt-5">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[color:var(--color-navy)]">
          <IconSparkle className="size-3.5 text-[color:var(--color-saffron)]" />
          Not sure what to ask?
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map(({ icon: Icon, title, example, tone }) => {
            const isSelected = selected === title;
            return (
              <button
                key={title}
                type="button"
                onClick={() => pickExample(title, example)}
                className={`interactive-lift flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                  isSelected
                    ? "border-[color:var(--color-navy)] bg-[color:var(--color-navy-soft)]"
                    : "border-[color:var(--color-border-warm)] hover:border-[color:var(--color-navy)] hover:bg-[color:var(--color-paper)]"
                }`}
              >
                <span className={`grid size-8 shrink-0 place-items-center rounded-full ${tone}`}>
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-[color:var(--color-ink)]">{title}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-[color:var(--color-ink-faint)]">
                    {example}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}