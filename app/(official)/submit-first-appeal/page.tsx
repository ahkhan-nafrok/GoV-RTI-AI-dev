"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { OfficialSiteShell } from "@/components/official/site-shell";
import { CaptchaWidget } from "@/components/official/captcha-widget";
import { IconShield } from "@/components/home/icons";

export default function SubmitFirstAppealGate() {
  const router = useRouter();
  const [regNo, setRegNo] = useState("");
  const [email, setEmail] = useState("");
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [attempted, setAttempted] = useState(false);

  const canSubmit = regNo.trim().length > 0 && email.trim().length > 0 && captchaVerified;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAttempted(true);
    if (!canSubmit) return;

    sessionStorage.setItem(
      "rti-appeal-gate",
      JSON.stringify({ regNo: regNo.trim(), email: email.trim() })
    );
    router.push("/submit-first-appeal/form");
  }

  return (
    <OfficialSiteShell>
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconShield className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
            First Appeal
          </p>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">
            Online RTI First Appeal Form
          </h2>
        </div>
      </div>
      <p className="mt-4 text-sm leading-6 text-[color:var(--color-ink-soft)]">
        If request registration no. is available please provide in the box given below.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-6 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 shadow-sm sm:p-8"
      >
        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> RTI Request Registration No.
          </label>
          <input
            value={regNo}
            onChange={(e) => setRegNo(e.target.value)}
            placeholder="e.g. DOPTR/E/2026/00123"
            className="mt-1.5 w-full max-w-sm rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)] sm:w-72"
          />
          {attempted && !regNo.trim() && (
            <p className="mt-1.5 text-xs font-medium text-[color:var(--color-error)]">This field is required.</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> Enter Email Id
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full max-w-sm rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)] sm:w-72"
          />
          {attempted && !email.trim() && (
            <p className="mt-1.5 text-xs font-medium text-[color:var(--color-error)]">This field is required.</p>
          )}
        </div>

        <div>
          <CaptchaWidget onVerifiedChange={setCaptchaVerified} />
          {attempted && !captchaVerified && (
            <p className="mt-1.5 text-xs font-medium text-[color:var(--color-error)]">
              Please enter the correct security code.
            </p>
          )}
        </div>

        <div className="flex justify-center pt-2">
          <button
            type="submit"
            className="rounded-full bg-[color:var(--color-navy)] px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)]"
          >
            Submit
          </button>
        </div>
      </form>
    </OfficialSiteShell>
  );
}