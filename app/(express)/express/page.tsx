"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell, Breadcrumbs, PageHeader } from "@/components/site-shell";
import { ErrorState } from "@/components/ui";

export default function ExpressPage() {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setStarting(true);
    try {
      const res = await fetch("/api/express/draft", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error);
        return;
      }
      router.push(`/express/draft/${json.draft.id}`);
    } finally {
      setStarting(false);
    }
  }

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Express" }]} />
      <PageHeader eyebrow="Beta" title="Express">
        <p>
          For people who already know RTI. Choose the authority yourself, write your own questions, and get a
          quick AI check that your chosen office is a plausible fit — no guided walkthrough.
        </p>
      </PageHeader>
      <div className="mt-8 max-w-2xl">
        {error && <ErrorState>{error}</ErrorState>}
        <button
          type="button"
          onClick={start}
          disabled={starting}
          className="mt-4 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-60"
        >
          {starting ? "Starting…" : "Start draft"}
        </button>
      </div>
    </AppShell>
  );
}