import Link from "next/link";
import { AIInterpretationCard, AIRecommendationCard, OfficialSourceCard, StatusBadge } from "@/components/ui";

const demo = {
  problem: "I applied for a passport and want to understand the recorded status of the application.",
  authority: "Passport Seva / Regional Passport Office",
  questions: ["Provide the current recorded status of the application.", "Provide copies or details of correspondence and recorded reasons relating to any delay."],
  status: "REQUEST TRANSFERRED TO OTHER PUBLIC AUTHORITY",
  response: "Your passport application is currently under police verification. No further records are available at this time.",
};

export function CaseDetail({ id, focus }: { id: string; focus?: "status" | "response" | "next-action" }) {
  return <div className="grid gap-5 lg:grid-cols-[0.72fr_1.28fr]"><aside className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm font-semibold text-slate-500">DEMO CASE</p><h2 className="mt-1 text-lg font-bold">{id}</h2><div className="mt-4"><StatusBadge status="Transferred" /></div><nav className="mt-6 grid gap-2 text-sm">{[["Overview", `/cases/${id}`], ["Status", `/cases/${id}/status`], ["Response", `/cases/${id}/response`], ["Next action", `/cases/${id}/next-action`]].map(([label, href]) => <Link key={href} href={href} className="rounded px-2 py-1.5 hover:bg-slate-100">{label}</Link>)}</nav></aside><div className="space-y-5">
    {!focus && <><section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-semibold">Original citizen problem</h2><p className="mt-2 text-sm leading-6 text-slate-700">{demo.problem}</p><h3 className="mt-5 font-semibold">Recommended authority</h3><p className="mt-2 text-sm text-slate-700">{demo.authority}</p><h3 className="mt-5 font-semibold">Generated request</h3><ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-slate-700">{demo.questions.map((question) => <li key={question}>{question}</li>)}</ol></section><AIInterpretationCard><p>The request was transferred, which appears to mean another authority may hold the relevant information. This is an interpretation; the official status is retained below.</p></AIInterpretationCard></>}
    {(focus === "status" || !focus) && <OfficialSourceCard><p className="font-semibold">OFFICIAL STATUS (SIMULATED)</p><p className="mt-2">{demo.status}</p><p className="mt-2 text-slate-500">Recorded as a synthetic demo event only.</p></OfficialSourceCard>}
    {focus === "response" && <><OfficialSourceCard><p className="font-semibold">OFFICIAL RESPONSE (SIMULATED)</p><p className="mt-2">{demo.response}</p></OfficialSourceCard><AIInterpretationCard><p>Q1 appears answered. Q2 appears partially addressed; the response mentions no further records but does not identify correspondence or recorded reasons.</p></AIInterpretationCard></>}
    {focus === "next-action" && <AIRecommendationCard><p>Consider continuing to track the application. The response appears to leave some requested material unclear and may warrant further review. This is guidance, not a legal conclusion.</p></AIRecommendationCard>}
  </div></div>;
}
