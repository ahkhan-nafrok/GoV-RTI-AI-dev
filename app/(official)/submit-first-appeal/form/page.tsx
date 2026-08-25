"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OfficialSiteShell } from "@/components/official/site-shell";

const MAX_CHARS = 3000;

/**
 * Mirrors the "Online RTI First Appeal Form" screen shown after the
 * gate page. Real portal prefills applicant details from the original
 * RTI record; since we don't validate against a real record (see gate
 * page), applicant fields here are editable by the user instead of
 * silently prefilled with fabricated data — fabricating "your name is X"
 * from an unverified reg no would be worse than asking.
 */
export default function AppealForm() {
  const router = useRouter();
  const [gate, setGate] = useState<{ regNo: string; email: string } | null>(null);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [isBpl, setIsBpl] = useState<"yes" | "no">("no");
  const [appealText, setAppealText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("rti-appeal-gate");
    if (!raw) {
      router.replace("/submit-first-appeal");
      return;
    }
    setGate(JSON.parse(raw));
  }, [router]);

  const charsLeft = MAX_CHARS - appealText.length;
  const canSubmit = name.trim() && address.trim() && appealText.trim().length > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAttempted(true);
    if (!canSubmit || !gate) return;

    sessionStorage.setItem(
      "rti-appeal-form",
      JSON.stringify({ name, address, isBpl, appealText, fileName })
    );
    // BPL applicants are fee-exempt — skip the payment step even though it
    // exists in this replica (see payment/page.tsx for why it exists at all).
    router.push(isBpl === "yes" ? "/submit-first-appeal/confirmation" : "/submit-first-appeal/payment");
  }

  if (!gate) return null;

  return (
    <OfficialSiteShell>
      <h2 className="mb-1 text-lg font-bold text-[#8b1a1a]">Online RTI First Appeal Form</h2>
      <p className="mb-6 text-[12px] text-[#444]">
        Appeal against RTI Request Registration No. <strong>{gate.regNo}</strong> ({gate.email})
      </p>

      <form onSubmit={handleSubmit} className="rounded border border-[#c9c9c9] bg-white p-6">
        <table className="w-full border-collapse text-[13px]">
          <tbody>
            <tr className="border-b border-[#eee]">
              <td className="w-56 py-3 align-top"><span className="text-[#8b1a1a]">*</span> Applicant Name</td>
              <td className="py-3">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-80 rounded border border-[#999] px-2 py-1"
                />
                {attempted && !name.trim() && <p className="mt-1 text-[11px] text-[#8b1a1a]">Required.</p>}
              </td>
            </tr>
            <tr className="border-b border-[#eee]">
              <td className="py-3 align-top"><span className="text-[#8b1a1a]">*</span> Address</td>
              <td className="py-3">
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  rows={2}
                  className="w-80 rounded border border-[#999] px-2 py-1"
                />
                {attempted && !address.trim() && <p className="mt-1 text-[11px] text-[#8b1a1a]">Required.</p>}
              </td>
            </tr>
            <tr className="border-b border-[#eee]">
              <td className="py-3 align-top">Is the Applicant Below Poverty Line?</td>
              <td className="py-3">
                <label className="mr-4">
                  <input type="radio" name="bpl" checked={isBpl === "yes"} onChange={() => setIsBpl("yes")} /> Yes
                </label>
                <label>
                  <input type="radio" name="bpl" checked={isBpl === "no"} onChange={() => setIsBpl("no")} /> No
                </label>
                {isBpl === "yes" && (
                  <p className="mt-1 text-[11px] text-[#444]">
                    BPL applicants are exempt from fees. Upload BPL certificate below.
                  </p>
                )}
              </td>
            </tr>
            <tr className="border-b border-[#eee]">
              <td className="py-3 align-top">
                <span className="text-[#8b1a1a]">*</span> Text for Appeal
              </td>
              <td className="py-3">
                <textarea
                  value={appealText}
                  maxLength={MAX_CHARS}
                  onChange={(e) => setAppealText(e.target.value)}
                  rows={8}
                  placeholder="State the grounds for your appeal — e.g. no response received within 30 days, response incomplete, information wrongly denied, etc."
                  className="w-full rounded border border-[#999] px-2 py-1"
                />
                <p className="mt-1 text-[11px] text-[#666]">
                  {charsLeft} of {MAX_CHARS} characters remaining. If your appeal exceeds this limit, upload it as a
                  supporting document instead.
                </p>
                {attempted && !appealText.trim() && (
                  <p className="mt-1 text-[11px] text-[#8b1a1a]">Required.</p>
                )}
              </td>
            </tr>
            <tr>
              <td className="py-3 align-top">Supporting Document</td>
              <td className="py-3">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
                  className="text-[12px]"
                />
                <p className="mt-1 text-[11px] text-[#666]">PDF format only, up to 1MB.</p>
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded border border-[#999] px-6 py-2 text-[13px]"
          >
            Back
          </button>
          <button
            type="submit"
            className="rounded bg-[#8b1a1a] px-6 py-2 text-[13px] font-bold text-white hover:bg-[#701515]"
          >
            {isBpl === "yes" ? "Submit Appeal" : "Proceed to Payment"}
          </button>
        </div>
      </form>
    </OfficialSiteShell>
  );
}
