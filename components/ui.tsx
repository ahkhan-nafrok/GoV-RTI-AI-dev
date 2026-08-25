import type { ReactNode } from "react";

export function StatusBadge({ status }: { status: string }) {
  const tone = status.toLowerCase().includes("response") ? "bg-emerald-100 text-emerald-800" : status.toLowerCase().includes("appeal") ? "bg-amber-100 text-amber-900" : "bg-sky-100 text-sky-800";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{status}</span>;
}

function SourceCard({ label, children, tone }: { label: string; children: ReactNode; tone: string }) {
  return <section className={`rounded-xl border p-5 ${tone}`}><p className="text-xs font-bold tracking-[0.12em]">{label}</p><div className="mt-2 text-sm leading-6 text-slate-700">{children}</div></section>;
}

export function OfficialSourceCard({ children }: { children: ReactNode }) { return <SourceCard label="OFFICIAL / SIMULATED RECORD" tone="border-slate-300 bg-white" >{children}</SourceCard>; }
export function AIInterpretationCard({ children }: { children: ReactNode }) { return <SourceCard label="AI INTERPRETATION" tone="border-sky-200 bg-sky-50" >{children}</SourceCard>; }
export function AIRecommendationCard({ children }: { children: ReactNode }) { return <SourceCard label="AI GUIDANCE / RECOMMENDATION" tone="border-teal-200 bg-teal-50" >{children}</SourceCard>; }

export function StepIndicator({ steps, active }: { steps: string[]; active: number }) {
  return <ol className="mb-8 flex flex-wrap gap-2 text-xs font-semibold text-slate-500">{steps.map((step, index) => <li key={step} className={`rounded-full px-3 py-1.5 ${index === active ? "bg-teal-700 text-white" : index < active ? "bg-teal-100 text-teal-800" : "bg-slate-100"}`}>{index + 1}. {step}</li>)}</ol>;
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) { return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center"><h2 className="font-semibold text-slate-900">{title}</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{children}</p></div>; }
export function ErrorState({ children }: { children: ReactNode }) { return <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{children}</div>; }
