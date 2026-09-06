"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppShell, Breadcrumbs } from "@/components/site-shell";
import { ExpressStageIndicator } from "@/components/express/ExpressStageIndicator";
import { expressCopy } from "@/lib/content/express-copy";
import { bandwidthEngine } from "@/lib/bandwidth/engine";
/**
 * SHELL SWAP: ExpressSiteShell -> AppShell + ExpressStageIndicator.
 * Colors migrated onto shared tokens. This is also the page flagged in
 * the prior status doc as "not yet redesigned to match the icon-header
 * treatment" — now it inherits the same shell as every other route,
 * so that gap closes as a side effect of this pass, not a separate fix.
 * Logic unchanged.
 */
function PaymentContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [method, setMethod] = useState<"upi" | "netbanking" | "card">("upi");
  const [processing, setProcessing] = useState(false);

useEffect(() => {
  bandwidthEngine
    .measureFetch(`/api/express/draft/${id}`)
    .then(({ response }) => response.json())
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
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Express", href: "/express" }, { label: "Payment" }]} />
      <ExpressStageIndicator stage="payment" />

      <div className="max-w-md space-y-5">
        <h1 className="text-lg font-bold text-[color:var(--color-ink)]">{expressCopy.payment.heading}</h1>

        <div className="rounded-lg border border-[color:var(--color-alert)]/20 bg-[color:var(--color-alert-soft)] px-4 py-3 text-xs text-[color:var(--color-alert)]">
          {expressCopy.payment.demoNotice}
        </div>

        <p className="text-sm text-[color:var(--color-ink)]">
          {expressCopy.payment.feeLabel}: <strong>₹10.00</strong>{" "}
          <span className="text-[color:var(--color-ink-faint)]">(simulated — no charge)</span>
        </p>

        <div className="space-y-2">
          {methods.map((m) => (
            <label
              key={m.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm ${
                method === m.id
                  ? "border-[color:var(--color-navy)] bg-[color:var(--color-navy-soft)]"
                  : "border-[color:var(--color-border-warm)]"
              }`}
            >
              <input type="radio" checked={method === m.id} onChange={() => setMethod(m.id)} className="accent-[color:var(--color-navy)]" />
              <span className="text-[color:var(--color-ink)]">{m.label}</span>
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={pay}
          disabled={processing}
          className="rounded-full bg-[color:var(--color-navy)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] disabled:opacity-60"
        >
          {processing ? "Processing…" : expressCopy.payment.ctaPrimary}
        </button>
      </div>
    </AppShell>
  );
}

export default function ExpressPaymentPage() {
  return (
    <Suspense fallback={null}>
      <PaymentContent />
    </Suspense>
  );
}
