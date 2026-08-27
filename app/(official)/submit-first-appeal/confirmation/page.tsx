"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OfficialSiteShell } from "@/components/official/site-shell";
import { IconCheck } from "@/components/home/icons";

function generateRegNo() {
  const year = new Date().getFullYear();
  const seq = Math.floor(10000 + Math.random() * 89999);
  return `DOPTR/A/${year}/${seq}`;
}

export default function AppealConfirmation() {
  const router = useRouter();
  const [gate, setGate] = useState<{ regNo: string; email: string } | null>(null);
  const [appealRegNo, setAppealRegNo] = useState<string | null>(null);

  useEffect(() => {
    const rawGate = sessionStorage.getItem("rti-appeal-gate");
    const rawForm = sessionStorage.getItem("rti-appeal-form");
    if (!rawGate || !rawForm) {
      router.replace("/submit-first-appeal");
      return;
    }
    setGate(JSON.parse(rawGate));
    setAppealRegNo(generateRegNo());
  }, [router]);

  if (!gate || !appealRegNo) return null;

  return (
    <OfficialSiteShell>
      <div className="rounded-2xl border border-[color:var(--color-ashoka)]/20 bg-[color:var(--color-ashoka-soft)] p-8 text-center shadow-sm">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-[color:var(--color-ashoka)] text-white">
          <IconCheck className="size-7" />
        </span>
        <h2 className="mt-4 text-xl font-bold tracking-tight text-[color:var(--color-ink)]">
          Appeal Submitted Successfully
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[color:var(--color-ink-soft)]">
          Your First Appeal against RTI Request Registration No.{" "}
          <strong className="text-[color:var(--color-ink)]">{gate.regNo}</strong> has been registered.
        </p>

        <div className="mx-auto mt-6 max-w-xs rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-6 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[color:var(--color-ink-faint)]">
            Appeal Registration Number
          </p>
          <p className="font-mono-num mt-1.5 text-xl font-bold tracking-wide text-[color:var(--color-navy)]">
            {appealRegNo}
          </p>
        </div>

        <p className="mx-auto mt-5 max-w-md text-xs leading-5 text-[color:var(--color-ink-faint)]">
          A confirmation has been sent to {gate.email}. Please quote this number for all future correspondence and
          status tracking. (Demo: no email is actually sent.)
        </p>
      </div>

      <div className="mt-6 flex justify-center gap-3">
        <a
          href="/view-status"
          className="rounded-full border border-[color:var(--color-border-warm)] px-6 py-3 text-sm font-semibold text-[color:var(--color-navy)] no-underline transition-colors hover:border-[color:var(--color-navy)] hover:bg-[color:var(--color-navy-soft)]"
        >
          Track Status
        </a>
        <a
          href="/"
          className="rounded-full bg-[color:var(--color-navy)] px-6 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[color:var(--color-navy-hover)]"
        >
          Return Home
        </a>
      </div>
    </OfficialSiteShell>
  );
}