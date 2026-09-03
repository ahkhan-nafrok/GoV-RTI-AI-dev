import type { ReactNode } from "react";
import Link from "next/link";

/**
 * Deliberately its own visual identity — not a reskin of Guided
 * (warm/reassuring, --color-* CSS vars) or Official (navy govt-replica
 * chrome). Fixed slate/teal Tailwind palette, no dependency on the
 * app's CSS custom properties, dense spacing, monospace for
 * reg-numbers. If this ever looks like it's "drifted" toward Official
 * or Guided styling, that's the signal something's wrong — the whole
 * point is that a screenshot alone tells you which route you're in.
 */

const STAGES = [
  { key: "draft", label: "Draft" },
  { key: "check", label: "Check" },
  { key: "file", label: "Applicant" },
  { key: "payment", label: "Payment" },
  { key: "filed", label: "Filed" },
] as const;

type StageKey = (typeof STAGES)[number]["key"];

export function ExpressSiteShell({
  children,
  stage,
  citizenName,
}: {
  children: ReactNode;
  stage: StageKey;
  citizenName?: string;
}) {
  const activeIndex = STAGES.findIndex((s) => s.key === stage);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-800 bg-slate-950 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <Link href="/express" className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded bg-teal-500 text-xs font-bold text-slate-950">
              E
            </span>
            <span className="text-sm font-bold tracking-wide text-white">EXPRESS FILING</span>
            <span className="rounded border border-teal-500/40 px-1.5 py-0.5 text-[10px] font-semibold text-teal-400">
              BETA
            </span>
          </Link>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-400">
            {citizenName && <span>Signed in as {citizenName}</span>}
            <Link href="/" className="hover:text-white">
              Exit
            </Link>
          </div>
        </div>
      </header>

      <div className="border-b border-slate-200 bg-white px-4 py-2.5 sm:px-8">
        <ol className="mx-auto flex max-w-5xl flex-wrap items-center gap-1.5 text-xs font-semibold">
          {STAGES.map((s, i) => {
            const active = i === activeIndex;
            const done = i < activeIndex;
            return (
              <li key={s.key} className="flex items-center gap-1.5">
                <span
                  className={`rounded px-2 py-1 ${
                    active
                      ? "bg-teal-600 text-white"
                      : done
                        ? "bg-teal-50 text-teal-700"
                        : "text-slate-400"
                  }`}
                >
                  {i + 1}. {s.label}
                </span>
                {i < STAGES.length - 1 && <span className="h-px w-3 bg-slate-200" aria-hidden />}
              </li>
            );
          })}
        </ol>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}