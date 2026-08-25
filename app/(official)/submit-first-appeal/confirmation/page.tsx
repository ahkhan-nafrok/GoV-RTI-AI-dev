"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OfficialSiteShell } from "@/components/official/site-shell";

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
      <div className="rounded border border-[#8fbf8f] bg-[#f1f9f1] p-6 text-center">
        <h2 className="mb-2 text-lg font-bold text-[#2e6b2e]">Appeal Submitted Successfully</h2>
        <p className="mb-4 text-[13px]">
          Your First Appeal against RTI Request Registration No. <strong>{gate.regNo}</strong> has been registered.
        </p>
        <p className="mb-1 text-[12px] text-[#444]">Appeal Registration Number</p>
        <p className="mb-4 text-2xl font-bold tracking-wide text-[#8b1a1a]">{appealRegNo}</p>
        <p className="text-[11px] text-[#666]">
          A confirmation has been sent to {gate.email}. Please quote this number for all future correspondence and
          status tracking. (Demo: no email is actually sent.)
        </p>
      </div>

      <div className="mt-6 flex justify-center gap-3">
        <a
          href="/view-status"
          className="rounded border border-[#999] px-5 py-2 text-[13px] text-[#1a4b8b] no-underline"
        >
          Track Status
        </a>
        <a
          href="/"
          className="rounded bg-[#8b1a1a] px-5 py-2 text-[13px] font-bold text-white no-underline"
        >
          Return Home
        </a>
      </div>
    </OfficialSiteShell>
  );
}
