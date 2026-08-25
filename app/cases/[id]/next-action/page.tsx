import { CaseDetail } from "@/components/case-detail";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
export default async function CaseNextActionPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <AppShell><Breadcrumbs items={[{ label: "History", href: "/view-history" }, { label: id, href: `/cases/${id}` }, { label: "Next action" }]} /><PageHeader title="Next-action guidance" /><div className="mt-8"><CaseDetail id={id} focus="next-action" /></div></AppShell>; }
