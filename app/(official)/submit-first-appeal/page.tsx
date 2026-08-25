"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { OfficialSiteShell } from "@/components/official/site-shell";
import { CaptchaWidget } from "@/components/official/captcha-widget";

/**
 * Mirrors https://rtionline.gov.in/appeal/firstAppeal.php
 *
 * Real portal validates reg no + email against the original RTI record
 * before letting the user proceed. Decision on record: this replica does
 * NOT do that lookup — any registration number + email combination is
 * accepted, since there's no real backing RTI record to validate against.
 * This is a deliberate scope cut for the demo, not an oversight.
 */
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
      <h2 className="mb-1 text-lg font-bold text-[#8b1a1a]">Online RTI First Appeal Form</h2>
      <p className="mb-6 text-[12px] text-[#444]">
        If request registration no. is available please provide in the box given below.
      </p>

      <form onSubmit={handleSubmit} className="rounded border border-[#c9c9c9] bg-white p-6">
        <table className="w-full border-collapse text-[13px]">
          <tbody>
            <tr className="border-b border-[#eee]">
              <td className="w-56 py-3 align-top">
                <span className="text-[#8b1a1a]">*</span> RTI Request Registration No.
              </td>
              <td className="py-3">
                <input
                  value={regNo}
                  onChange={(e) => setRegNo(e.target.value)}
                  placeholder="e.g. DOPTR/E/2026/00123"
                  className="w-72 rounded border border-[#999] px-2 py-1"
                />
                {attempted && !regNo.trim() && (
                  <p className="mt-1 text-[11px] text-[#8b1a1a]">This field is required.</p>
                )}
              </td>
            </tr>
            <tr className="border-b border-[#eee]">
              <td className="py-3 align-top">
                <span className="text-[#8b1a1a]">*</span> Enter Email Id
              </td>
              <td className="py-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-72 rounded border border-[#999] px-2 py-1"
                />
                {attempted && !email.trim() && (
                  <p className="mt-1 text-[11px] text-[#8b1a1a]">This field is required.</p>
                )}
              </td>
            </tr>
            <tr>
              <td className="py-3 align-top">
                <span className="text-[#8b1a1a]">*</span> Enter Security Code
              </td>
              <td className="py-3">
                <CaptchaWidget onVerifiedChange={setCaptchaVerified} />
                {attempted && !captchaVerified && (
                  <p className="mt-1 text-[11px] text-[#8b1a1a]">Please enter the correct security code.</p>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-6 flex justify-center">
          <button
            type="submit"
            className="rounded bg-[#8b1a1a] px-6 py-2 text-[13px] font-bold text-white hover:bg-[#701515]"
          >
            Submit
          </button>
        </div>
      </form>
    </OfficialSiteShell>
  );
}
