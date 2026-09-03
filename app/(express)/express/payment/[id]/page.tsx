"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { ExpressSiteShell } from "@/components/express/ExpressSiteShell";
import { expressCopy } from "@/lib/content/express-copy";

function PaymentContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [method, setMethod] = useState<"upi" | "netbanking" | "card">("upi");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetch(`/api/express/draft/${id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error || !json.draft?.applicantName) {
          router.replace(`/express/file/${id}`);
          return;
        }
        if (json.draft.stage === "submitted") {
          router.replace(`/express/confirmation/${id}`);
          return;
        }
        setReady(true);
      });
  }, [id, router]);

  function pay() {
    setProcessing(true);
    setTimeout(() => router.push(`/express/confirmation/${id}`), 800);
  }

  if (!ready) return null;

  const methods = [
    { id: "upi", label: "UPI" },
    { id: "netbanking", label: "Internet Banking" },
    { id: "card", label: "Debit / Credit Card" },
  ] as const;

  return (
    <ExpressSiteShell stage="payment">
      <div className="max-w-md space-y-5">
        <h1 className="text-lg font-bold text-slate-900">{expressCopy.payment.heading}</h1>

        <div className="rounded border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          {expressCopy.payment.demoNotice}
        </div>

        <p className="text-sm text-slate-700">
          {expressCopy.payment.feeLabel}: <strong>₹10.00</strong>{" "}
          <span className="text-slate-400">(simulated — no charge)</span>
        </p>

        <div className="space-y-2">
          {methods.map((m) => (
            <label
              key={m.id}
              className={`flex cursor-pointer items-center gap-3 rounded border p-3 text-sm ${
                method === m.id ? "border-teal-600 bg-teal-50" : "border-slate-200"
              }`}
            >
              <input type="radio" checked={method === m.id} onChange={() => setMethod(m.id)} />
              {m.label}
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={pay}
          disabled={processing}
          className="rounded bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
        >
          {processing ? "Processing…" : expressCopy.payment.ctaPrimary}
        </button>
      </div>
    </ExpressSiteShell>
  );
}

export default function ExpressPaymentPage() {
  return (
    <Suspense fallback={null}>
      <PaymentContent />
    </Suspense>
  );
}