"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OfficialSiteShell } from "@/components/official/site-shell";
import { IconDraft, IconShield } from "@/components/home/icons";

const MAX_CHARS = 3000;

/**
 * Gate shape is { regNo, submissionId? } — no email, matching the
 * simplified login-only gate in appeal-gate-client.tsx.
 *
 * ADDED: "Prefill with DigiLocker" — fetches the signed-in citizen's
 * name/address from GET /api/citizen/me and fills both fields in one
 * click. Deliberately scoped to Name + Address only, per explicit
 * instruction — Text for Appeal and Supporting Document stay fully
 * manual, since those are the citizen's own words, not identity data
 * DigiLocker would ever hold. Fields remain editable after prefill;
 * this is a convenience, not a lock.
 */
export default function AppealForm() {
  const router = useRouter();
  const [gate, setGate] = useState<{ regNo: string; submissionId?: string } | null>(null);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [isBpl, setIsBpl] = useState<"yes" | "no">("no");
  const [appealText, setAppealText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);

  const [prefilling, setPrefilling] = useState(false);
  const [prefillError, setPrefillError] = useState<string | null>(null);
  const [prefilled, setPrefilled] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("rti-appeal-gate");
    if (!raw) {
      router.replace("/submit-first-appeal");
      return;
    }
    setGate(JSON.parse(raw));
  }, [router]);

  async function prefillFromDigiLocker() {
    setPrefilling(true);
    setPrefillError(null);
    try {
      const res = await fetch("/api/citizen/me");
      const json = await res.json();
      if (res.status === 401) {
        router.push(`/login?returnTo=${encodeURIComponent("/submit-first-appeal/form")}`);
        return;
      }
      if (!res.ok) {
        setPrefillError(json.error ?? "We couldn't fetch your details. Please enter them manually.");
        return;
      }
      setName(json.name);
      setAddress(json.address);
      setPrefilled(true);
    } catch {
      setPrefillError("We couldn't fetch your details. Please enter them manually.");
    } finally {
      setPrefilling(false);
    }
  }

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
    // BPL always skips payment (fee-exempt by law). Non-BPL still goes
    // through the payment step as a UX placeholder even though the
    // real portal charges nothing here — see the note on that page.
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
        <strong className="text-[color:var(--color-ink)]">{gate.regNo}</strong>
      </p>

      <div className="mt-4 rounded-lg border border-[color:var(--color-accent-blue)]/25 bg-[color:var(--color-accent-blue-soft)] px-3.5 py-2.5 text-xs leading-5 text-[color:var(--color-accent-blue)]">
        A First Appeal is free to file at the Central Government level — there is no fee, for BPL or non-BPL
        applicants. Fill in your details and the grounds for your appeal below.
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-6 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 shadow-sm sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-4 py-3">
          <p className="text-xs leading-5 text-[color:var(--color-ink-soft)]">
            You&apos;re signed in — we can fill your name and address for you, or you can type them yourself
            below.
          </p>
          <button
            type="button"
            onClick={prefillFromDigiLocker}
            disabled={prefilling}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[color:var(--color-navy)] bg-[color:var(--color-navy-soft)] px-4 py-2 text-xs font-semibold text-[color:var(--color-navy)] transition-colors hover:bg-[color:var(--color-navy)] hover:text-white disabled:opacity-60"
          >
            <IconShield className="size-3.5" />
            {prefilling ? "Fetching…" : prefilled ? "Refetched from DigiLocker" : "Prefill with DigiLocker"}
          </button>
        </div>
        {prefillError && (
          <p className="text-xs font-medium text-[color:var(--color-error)]">{prefillError}</p>
        )}
        {prefilled && !prefillError && (
          <p className="text-xs font-medium text-[color:var(--color-ashoka)]">
            Filled from your DigiLocker-linked details below — feel free to edit if anything&apos;s off.
          </p>
        )}

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> Applicant Name
          </label>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setPrefilled(false);
            }}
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
            onChange={(e) => {
              setAddress(e.target.value);
              setPrefilled(false);
            }}
            rows={2}
            className="mt-1.5 w-full max-w-sm resize-y rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)] sm:w-80"
          />
          {attempted && !address.trim() && (
            <p className="mt-1.5 text-xs font-medium text-[color:var(--color-error)]">Required.</p>
          )}
        </div>

        <div>
          <p className="text-sm font-medium text-[color:var(--color-ink)]">Is the Applicant Below Poverty Line?</p>
          <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">
            This doesn&apos;t change the fee — First Appeal has none either way. It skips the payment step below,
            matching how BPL status is handled elsewhere in this application.
          </p>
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
              Upload your BPL certificate below along with your appeal.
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
          <p className="mt-1.5 text-xs text-[color:var(--color-ink-faint)]">
            PDF format only, up to 1MB. (Demo — not actually uploaded.)
          </p>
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