import { CaseDetail } from "@/components/case-detail";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
export default async function CaseStatusPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <AppShell><Breadcrumbs items={[{ label: "History", href: "/view-history" }, { label: id, href: `/cases/${id}` }, { label: "Status" }]} /><PageHeader title="Case status" /><div className="mt-8"><CaseDetail id={id} focus="status" /></div></AppShell>; }
