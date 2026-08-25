import { CaseDetail } from "@/components/case-detail";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
export default async function CaseResponsePage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <AppShell><Breadcrumbs items={[{ label: "History", href: "/view-history" }, { label: id, href: `/cases/${id}` }, { label: "Response" }]} /><PageHeader title="Response analysis" /><div className="mt-8"><CaseDetail id={id} focus="response" /></div></AppShell>; }
