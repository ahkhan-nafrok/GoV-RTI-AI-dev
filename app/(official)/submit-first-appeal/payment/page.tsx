"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell, Breadcrumbs } from "@/components/site-shell";
import { IconLock } from "@/components/home/icons";
import { MODE_CLASSES } from "@/components/ui";
/** SHELL SWAP: OfficialSiteShell -> AppShell. Logic unchanged. */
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

  const methods = [
    { id: "upi", label: "UPI" },
    { id: "netbanking", label: "Internet Banking" },
    { id: "card", label: "Debit / Credit Card (Master/Visa/RuPay)" },
  ] as const;

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "First Appeal", href: "/submit-first-appeal" }, { label: "Payment" }]} />
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconLock className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
            First Appeal
          </p>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">Payment</h2>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-[color:var(--color-alert)]/20 bg-[color:var(--color-alert-soft)] px-4 py-3 text-xs leading-5 text-[color:var(--color-alert)]">
        For demonstration purposes only. No real payment is processed. (The real RTI Online portal does not charge
        a fee for First Appeal at the Central Government level - this step is included here as a UX placeholder,
        not because it reflects the actual process.)
      </div>

    <div className={`mt-6 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 sm:p-8 ${MODE_CLASSES.surfaceShadow}`}>
        <p className="text-sm text-[color:var(--color-ink)]">
          Appeal fee: <strong className="text-base">Rs. 0.00</strong>{" "}
          <span className="text-[color:var(--color-ink-faint)]">(simulated - no charge)</span>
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
                  <input
                    type="radio"
                    name="method"
                    checked={selected}
                    onChange={() => setMethod(m.id)}
                    className="accent-[color:var(--color-navy)]"
                  />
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
