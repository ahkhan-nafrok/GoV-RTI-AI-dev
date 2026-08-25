import { CaseDetail } from "@/components/case-detail";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
export default async function CasePage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <AppShell><Breadcrumbs items={[{ label: "History", href: "/view-history" }, { label: id }]} /><PageHeader title="RTI case lifecycle"><p>Synthetic demonstration case. Official and AI-derived content are separated below.</p></PageHeader><div className="mt-8"><CaseDetail id={id} /></div></AppShell>; }
