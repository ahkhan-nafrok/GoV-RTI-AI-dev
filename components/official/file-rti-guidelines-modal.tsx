"use client";

import { useEffect, useState } from "react";
import { IconShield } from "@/components/home/icons";
import { MODE_CLASSES } from "@/components/ui";

const STORAGE_KEY = "rti-file-rti-guidelines-seen";

/**
 * Scoped to /file-rti only — mounted once, on the entry page
 * (app/(official)/file-rti/page.tsx), right after the session gate
 * passes. Shown once per login session via sessionStorage, matching
 * this route's existing sessionStorage-bridge pattern rather than
 * adding a DB column for a one-time UI acknowledgement.
 *
 * sessionStorage access is wrapped in try/catch — private-browsing
 * contexts can throw on read/write; this is a convenience gate, not a
 * gate that should ever block filing if storage is unavailable.
 *
 * RESTYLED (CODEBASE_AUDIT_AND_MIGRATION_PLAN.md §8 — "modal fade/
 * scale-in is Rich-only; Light = instant toggle"): the dialog panel
 * previously had a hardcoded shadow-xl and appeared with no animation
 * at all. Now uses MODE_CLASSES.surfaceShadow (flat/bordered in Light,
 * elevated in Rich) and MODE_CLASSES.modalPop (instant appearance in
 * Light, a short fade/scale-in in Rich — see app/globals.css's
 * .modal-pop for why this is defined explicitly rather than leaning on
 * the global motion-kill alone). No logic changed: same
 * open/acknowledged state, same sessionStorage gate, same dismiss
 * behavior.
 */
export function FileRtiGuidelinesModal() {
  const [open, setOpen] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    try {
      if (!sessionStorage.getItem(STORAGE_KEY)) setOpen(true);
    } catch {
      // sessionStorage unavailable — skip the modal rather than block entry.
    }
  }, []);

  function dismiss() {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // no-op
    }
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8">
      <div
        className={`max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-6 sm:p-7 ${MODE_CLASSES.surfaceShadow} ${MODE_CLASSES.modalPop}`}
      >
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
            <IconShield className="size-4.5" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[color:var(--color-ink)]">
              Guidelines for Filing an RTI Request
            </h2>
            <p className="mt-0.5 text-xs text-[color:var(--color-ink-faint)]">
              Please read these guidelines before starting your application.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-6 text-[color:var(--color-ink-soft)]">
          <p>
            This is a citizen guidance replica of the Central Government RTI Online filing flow, built for
            reference and demonstration — not the official government portal.
          </p>
          <p>
            Enter your request in the application text field. The application text is limited to 3,000 characters
            and supports letters, numbers, and common punctuation.
          </p>
          <p>
            Do not upload Aadhaar, PAN, or other personal identity documents. A supporting document is only needed
            if you are claiming BPL status — it should be your BPL certificate.
          </p>
          <p>
            Select a payment method after completing the request. Payments can be made via internet banking,
            debit/credit card, or UPI, subject to the applicable RTI Rules, 2012 fee (₹10).
          </p>
          <p>
            Applicants below the poverty line are not required to pay the fee, but a valid BPL certificate must be
            uploaded with the request.
          </p>
          <p>
            A unique registration number is issued after submission. Allow 24–48 hours for confirmation.
          </p>
          <p>
            You can submit a First Appeal online if you&apos;re dissatisfied with the response or haven&apos;t
            received one. No fee is charged for filing a First Appeal at the Central Government level.
          </p>
          <p>
            The provisions of the RTI Act, 2005 and its rules apply to all requests filed here.
          </p>
        </div>

        <label className="mt-5 flex items-start gap-2.5 text-sm text-[color:var(--color-ink)]">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            className="mt-0.5 accent-[color:var(--color-navy)]"
          />
          I have read and understood the above guidelines.
        </label>

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={dismiss}
            className="rounded-full border border-[color:var(--color-border-warm)] px-5 py-2.5 text-sm font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={dismiss}
            disabled={!acknowledged}
            className="rounded-full bg-[color:var(--color-navy)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)] disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}