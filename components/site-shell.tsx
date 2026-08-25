import Link from "next/link";
import type { ReactNode } from "react";

const primaryLinks = [
  ["Home", "/"],
  ["Submit request", "/submit-request"],
  ["First appeal", "/submit-first-appeal"],
  ["View status", "/view-status"],
  ["View history", "/view-history"],
] as const;

const helpLinks = [
  ["User manual", "/user-manual"],
  ["FAQ", "/faq"],
  ["Contact", "/contact-us"],
  ["Payment reconciliation", "/payment-reconciliation"],
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-3 font-semibold text-slate-950">
          <span className="grid size-9 place-items-center rounded-lg bg-teal-700 text-sm font-bold text-white">RTI</span>
          <span>RTI Guidance <span className="font-normal text-slate-500">Central Government</span></span>
        </Link>
        <nav aria-label="Primary navigation" className="order-3 flex w-full gap-x-5 overflow-x-auto whitespace-nowrap text-sm text-slate-600 lg:order-2 lg:w-auto">
          {primaryLinks.map(([label, href]) => <Link key={href} href={href} className="py-1 hover:text-teal-800">{label}</Link>)}
        </nav>
        <Link href="/express" className="rounded-full border border-teal-700 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50">Express <span className="ml-1 text-[10px]">BETA</span></Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 text-sm sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
        <div><p className="font-semibold text-slate-900">RTI Guidance</p><p className="mt-2 max-w-sm text-slate-600">A citizen guidance layer for Central Government RTI. It is not the official RTI Online portal.</p></div>
        <div><p className="font-semibold text-slate-900">Help</p><div className="mt-2 grid gap-2">{helpLinks.map(([label, href]) => <Link key={href} href={href} className="text-slate-600 hover:text-teal-800">{label}</Link>)}</div></div>
        <div><p className="font-semibold text-slate-900">Official service</p><a className="mt-2 inline-block text-teal-800 underline" href="https://rtionline.gov.in/" target="_blank" rel="noreferrer">RTI Online portal</a><br /><Link href="/policies" className="mt-2 inline-block text-slate-600 hover:text-teal-800">Policies &amp; disclaimers</Link></div>
      </div>
    </footer>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return <><SiteHeader /><main className="mx-auto min-h-[65vh] max-w-7xl px-5 py-8 sm:px-8">{children}</main><SiteFooter /></>;
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap gap-2 text-sm text-slate-500">{items.map((item, index) => <span key={item.label} className="flex gap-2">{index > 0 && <span>/</span>}{item.href ? <Link href={item.href} className="hover:text-teal-800">{item.label}</Link> : <span>{item.label}</span>}</span>)}</nav>;
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return <section className="max-w-3xl"><p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-700">{eyebrow ?? "RTI Guidance"}</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>{children && <div className="mt-4 text-lg leading-8 text-slate-600">{children}</div>}</section>;
}
