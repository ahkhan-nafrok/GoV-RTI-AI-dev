"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OfficialSiteShell } from "@/components/official/site-shell";

/**
 * IMPORTANT — factual note for whoever reads this later:
 * The real rtionline.gov.in portal does NOT charge a fee for First Appeal
 * at the Central Government level (only the original RTI request has the
 * ₹10 fee). This screen exists anyway on an explicit product decision
 * ("include a fake payment step anyway — some users expect it"), not
 * because it mirrors reality. Keep the "for demonstration" labeling below
 * intact so this doesn't get mistaken for factual accuracy.
 */
export default function AppealPayment() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [method, setMethod] = useState<"netbanking" | "card" | "upi">("upi");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!sessionStorage.getItem("rti-appeal-form")) {
      router.replace("/submit-first-appeal");
      return;
    }
    setReady(true);
  }, [router]);

  function handlePay() {
    setProcessing(true);
    setTimeout(() => {
      sessionStorage.setItem("rti-appeal-payment", JSON.stringify({ method, paidAt: new Date().toISOString() }));
      router.push("/submit-first-appeal/confirmation");
    }, 900);
  }

  if (!ready) return null;

  return (
    <OfficialSiteShell>
      <h2 className="mb-1 text-lg font-bold text-[#8b1a1a]">Payment</h2>
      <div className="mb-4 rounded border border-[#e0c060] bg-[#fff8e1] p-3 text-[11px] text-[#6b5a10]">
        For demonstration purposes only. No real payment is processed. (The real RTI Online portal does not charge
        a fee for First Appeal at the Central Government level — this step is included here as a UX placeholder,
        not because it reflects the actual process.)
      </div>

      <div className="rounded border border-[#c9c9c9] bg-white p-6 text-[13px]">
        <p className="mb-4">
          Appeal fee: <strong>₹0.00</strong> <span className="text-[#666]">(simulated — no charge)</span>
        </p>

        <fieldset className="mb-6">
          <legend className="mb-2 font-bold">Select Payment Method</legend>
          {[
            { id: "upi", label: "UPI" },
            { id: "netbanking", label: "Internet Banking" },
            { id: "card", label: "Debit / Credit Card (Master/Visa/RuPay)" },
          ].map((m) => (
            <label key={m.id} className="mb-1 block">
              <input
                type="radio"
                name="method"
                checked={method === m.id}
                onChange={() => setMethod(m.id as typeof method)}
                className="mr-2"
              />
              {m.label}
            </label>
          ))}
        </fieldset>

        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded border border-[#999] px-6 py-2"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handlePay}
            disabled={processing}
            className="rounded bg-[#8b1a1a] px-6 py-2 font-bold text-white hover:bg-[#701515] disabled:opacity-60"
          >
            {processing ? "Processing…" : "Make Payment"}
          </button>
        </div>
      </div>
    </OfficialSiteShell>
  );
}
