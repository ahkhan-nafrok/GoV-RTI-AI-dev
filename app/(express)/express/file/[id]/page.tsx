"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { expressCopy } from "@/lib/content/express-copy";
import { OfficialSourceCard, ErrorState } from "@/components/ui";
import type { ExpressStage } from "@/lib/validation/schema";

export default function ExpressFilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [stage, setStage] = useState<ExpressStage | null>(null);
  const [registrationNumber, setRegistrationNumber] = useState<string | null>(null);
  const [filing, setFiling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const navEntry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const isReload = navEntry?.type === "reload";

    fetch(`/api/express/draft/${id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) {
          setError(json.error);
          return;
        }
        const draft = json.draft;
        if (draft.stage === "submitted") {
          setStage("submitted");
          setRegistrationNumber(draft.registrationNumber);
          return; // always show the receipt, reload or not
        }
        if (draft.stage === "draft" || isReload) {
          router.replace(`/express/draft/${id}`);
          return;
        }
        setStage(draft.stage);
      });
  }, [id, router]);

  async function file() {
    setFiling(true);
    try {
      const res = await fetch(`/api/express/file/${id}`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error);
        return;
      }
      setStage("submitted");
      setRegistrationNumber(json.draft.registrationNumber);
    } finally {
      setFiling(false);
    }
  }

  if (error) return <ErrorState>{error}</ErrorState>;
  if (!stage) return <p className="text-sm text-slate-600">Loading…</p>;

  if (stage === "submitted") {
    return (
      <section className="max-w-2xl space-y-5">
        <h1 className="text-lg font-semibold text-slate-950">{expressCopy.file.filedHeading}</h1>
        <OfficialSourceCard>
          <p className="font-semibold">{expressCopy.file.demoNoticeHeading}</p>
          <p className="mt-2">{expressCopy.file.demoNoticeBody}</p>
          <p className="mt-3">
            <span className="font-semibold">{expressCopy.file.registrationLabel}: </span>
            {registrationNumber}
          </p>
        </OfficialSourceCard>
        <p className="text-sm text-slate-600">{expressCopy.file.filedBody}</p>
      </section>
    );
  }

  return (
    <section className="max-w-2xl space-y-5">
      <h1 className="text-lg font-semibold text-slate-950">{expressCopy.file.heading}</h1>
      <OfficialSourceCard>
        <p>{expressCopy.file.demoNoticeBody}</p>
      </OfficialSourceCard>
      <button
        type="button"
        onClick={file}
        disabled={filing}
        className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-60"
      >
        {filing ? "Filing…" : expressCopy.file.ctaPrimary}
      </button>
    </section>
  );
}