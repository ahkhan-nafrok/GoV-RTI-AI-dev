"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OfficialSiteShell } from "@/components/official/site-shell";
import { IconDraft } from "@/components/home/icons";

const MAX_CHARS = 3000;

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
    router.push(isBpl === "yes" ? "/submit-first-appeal/confirmation" : "/submit-first-appeal/payment");
  }

  if (!gate) return null;

  return (
    <OfficialSiteShell>
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconDraft className="size-5" />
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
        Appeal against RTI Request Registration No.{" "}
        <strong className="text-[color:var(--color-ink)]">{gate.regNo}</strong> ({gate.email})
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-6 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 shadow-sm sm:p-8"
      >
        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> Applicant Name
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full max-w-sm rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)] sm:w-80"
          />
          {attempted && !name.trim() && (
            <p className="mt-1.5 text-xs font-medium text-[color:var(--color-error)]">Required.</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> Address
          </label>
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows={2}
            className="mt-1.5 w-full max-w-sm resize-y rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)] sm:w-80"
          />
          {attempted && !address.trim() && (
            <p className="mt-1.5 text-xs font-medium text-[color:var(--color-error)]">Required.</p>
          )}
        </div>

        <div>
          <p className="text-sm font-medium text-[color:var(--color-ink)]">Is the Applicant Below Poverty Line?</p>
          <div className="mt-2 flex gap-5 text-sm text-[color:var(--color-ink-soft)]">
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="bpl"
                checked={isBpl === "yes"}
                onChange={() => setIsBpl("yes")}
                className="accent-[color:var(--color-navy)]"
              />
              Yes
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="bpl"
                checked={isBpl === "no"}
                onChange={() => setIsBpl("no")}
                className="accent-[color:var(--color-navy)]"
              />
              No
            </label>
          </div>
          {isBpl === "yes" && (
            <p className="mt-2 rounded-lg border border-[color:var(--color-alert)]/20 bg-[color:var(--color-alert-soft)] px-3 py-2 text-xs leading-5 text-[color:var(--color-alert)]">
              BPL applicants are exempt from fees. Upload BPL certificate below.
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> Text for Appeal
          </label>
          <textarea
            value={appealText}
            maxLength={MAX_CHARS}
            onChange={(e) => setAppealText(e.target.value)}
            rows={8}
            placeholder="State the grounds for your appeal - e.g. no response received within 30 days, response incomplete, information wrongly denied, etc."
            className="mt-1.5 w-full resize-y rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm leading-6 text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
          />
          <p className="mt-1.5 text-xs text-[color:var(--color-ink-faint)]">
            {charsLeft} of {MAX_CHARS} characters remaining. If your appeal exceeds this limit, upload it as a
            supporting document instead.
          </p>
          {attempted && !appealText.trim() && (
            <p className="mt-1 text-xs font-medium text-[color:var(--color-error)]">Required.</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">Supporting Document</label>
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
            className="mt-1.5 block text-sm text-[color:var(--color-ink-soft)] file:mr-3 file:rounded-full file:border-0 file:bg-[color:var(--color-navy-soft)] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[color:var(--color-navy)] hover:file:bg-[color:var(--color-navy)] hover:file:text-white"
          />
          <p className="mt-1.5 text-xs text-[color:var(--color-ink-faint)]">PDF format only, up to 1MB.</p>
        </div>

        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-full border border-[color:var(--color-border-warm)] px-6 py-3 text-sm font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
          >
            Back
          </button>
          <button
            type="submit"
            className="rounded-full bg-[color:var(--color-navy)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-navy-hover)]"
          >
            {isBpl === "yes" ? "Submit Appeal" : "Proceed to Payment"}
          </button>
        </div>
      </form>
    </OfficialSiteShell>
  );
}