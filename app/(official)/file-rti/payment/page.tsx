"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { AppShell, Breadcrumbs } from "@/components/site-shell";
import { IconLock } from "@/components/home/icons";
import { MODE_CLASSES } from "@/components/ui";
/** SHELL SWAP: OfficialSiteShell -> AppShell. Logic unchanged. */
function PaymentContent() {
  const router = useRouter();
  const params = useSearchParams();
  const journeyId = params.get("journeyId") ?? "";
  const [ready, setReady] = useState(false);
  const [method, setMethod] = useState<"netbanking" | "card" | "upi">("upi");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("rti-file-rti-form");
    if (!raw || !journeyId) {
      router.replace(`/file-rti?journeyId=${encodeURIComponent(journeyId)}`);
      return;
    }
    setReady(true);
  }, [router, journeyId]);

  function handlePay() {
    setProcessing(true);
    setTimeout(() => {
      sessionStorage.setItem("rti-file-rti-payment", JSON.stringify({ method, paidAt: new Date().toISOString() }));
      router.push(`/file-rti/confirmation?journeyId=${encodeURIComponent(journeyId)}`);
    }, 900);
  }

  if (!ready) return null;

  const methods = [
    { id: "upi", label: "UPI" },
    { id: "netbanking", label: "Internet Banking" },
    { id: "card", label: "Debit / Credit Card (Master/Visa/RuPay)" },
  ] as const;

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "File RTI", href: "/file-rti" }, { label: "Payment" }]} />
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconLock className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
            RTI Application
          </p>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">Payment</h2>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-[color:var(--color-alert)]/20 bg-[color:var(--color-alert-soft)] px-4 py-3 text-xs leading-5 text-[color:var(--color-alert)]">
        For demonstration purposes only. No real payment is processed.
      </div>

    <div className={`mt-6 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 sm:p-8 ${MODE_CLASSES.surfaceShadow}`}>
        <p className="text-sm text-[color:var(--color-ink)]">
          RTI application fee: <strong className="text-base">₹10.00</strong>{" "}
          <span className="text-[color:var(--color-ink-faint)]">(simulated — no charge)</span>
        </p>

        <fieldset className="mt-6">
          <legend className="mb-3 text-sm font-semibold text-[color:var(--color-ink)]">Select Payment Method</legend>
          <div className="space-y-2">
            {methods.map((m) => {
              const selected = method === m.id;
              return (
                <label
                  key={m.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition-colors ${
                    selected
                      ? "border-[color:var(--color-navy)] bg-[color:var(--color-navy-soft)]"
                      : "border-[color:var(--color-border-warm)] hover:border-[color:var(--color-navy)]"
                  }`}
                >
                  <input type="radio" name="method" checked={selected} onChange={() => setMethod(m.id)} className="accent-[color:var(--color-navy)]" />
                  <span className="text-[color:var(--color-ink)]">{m.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-full border border-[color:var(--color-border-warm)] px-6 py-3 text-sm font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handlePay}
            disabled={processing}
            className="rounded-full bg-[color:var(--color-navy)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] disabled:opacity-60"
          >
            {processing ? "Processing..." : "Make Payment"}
          </button>
        </div>
      </div>
    </AppShell>
  );
}

export default function FileRtiPayment() {
  return (
    <Suspense fallback={null}>
      <PaymentContent />
    </Suspense>
  );
}
