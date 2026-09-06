// components/express/ExpressFileFormClient.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { expressCopy } from "@/lib/content/express-copy";
import { IconDraft, IconShield } from "@/components/home/icons";
import { bandwidthEngine } from "@/lib/bandwidth/engine";
import { MODE_CLASSES } from "@/components/ui";

/** INSTRUMENTED — the applicant-details save (submit()) is a named "filing POST" priority per the audit; the DigiLocker prefill fetch is wired too since it's on the same critical path. Logic unchanged. */

const MAX_FILES = 3;
const ACCEPTED_TYPES = [".pdf", ".jpg", ".jpeg", ".png"];

export function ExpressFileFormClient({
  draftId,
  authorityName,
  checklist,
  initialName,
  initialAddress,
  citizenName,
}: {
  draftId: string;
  authorityName: string;
  checklist: string[];
  initialName: string;
  initialAddress: string;
  citizenName: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [address, setAddress] = useState(initialAddress);
  const [isBpl, setIsBpl] = useState<"yes" | "no">("no");
  const [files, setFiles] = useState<string[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);

  const [prefilling, setPrefilling] = useState(false);
  const [prefillError, setPrefillError] = useState<string | null>(null);
  const [prefilled, setPrefilled] = useState(false);

  const canSubmit = name.trim().length > 0 && address.trim().length > 0;

  async function prefillFromDigiLocker() {
    setPrefilling(true);
    setPrefillError(null);
    try {
      const { response } = await bandwidthEngine.measureFetch("/api/citizen/me");
      const json = await response.json();
      if (response.status === 401) {
        router.push(`/login?returnTo=${encodeURIComponent(`/express/file/${draftId}`)}`);
        return;
      }
      if (!response.ok) {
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

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (files.length >= MAX_FILES) {
      setFileError(`You can attach up to ${MAX_FILES} files.`);
      return;
    }
    const lower = f.name.toLowerCase();
    if (!ACCEPTED_TYPES.some((ext) => lower.endsWith(ext))) {
      setFileError("Only PDF, JPG, or PNG files are accepted.");
      return;
    }
    setFileError(null);
    setFiles((prev) => [...prev, f.name]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setAttempted(true);
    if (!canSubmit) return;

    setSaving(true);
    setError(null);
    try {
      const { response } = await bandwidthEngine.measureFetch(`/api/express/file/${draftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicantName: name,
          applicantAddress: address,
          isBpl: isBpl === "yes",
          fileNames: files,
        }),
      });
      const json = await response.json();
      if (response.status === 401) {
        router.push(`/login?returnTo=${encodeURIComponent(`/express/file/${draftId}`)}`);
        return;
      }
      if (!response.ok) {
        setError(json.error ?? "Couldn't save applicant details.");
        return;
      }
      router.push(isBpl === "yes" ? `/express/confirmation/${draftId}` : `/express/payment/${draftId}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconDraft className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
            Signed in as {citizenName}
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">{expressCopy.file.heading}</h1>
        </div>
      </div>
      <p className="text-sm leading-6 text-[color:var(--color-ink-soft)]">
        Fill in your own applicant details below. Nothing here is auto-drafted for you.
      </p>

    <div className={`rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5 ${MODE_CLASSES.surfaceShadow}`}>
        <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--color-ink-faint)]">
          {expressCopy.file.filingWithLabel}
        </p>
        <p className="mt-1 text-sm font-semibold text-[color:var(--color-ink)]">{authorityName}</p>
        {checklist.length > 0 && (
          <>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[color:var(--color-ink-faint)]">
              {expressCopy.file.haveReadyLabel}
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-[color:var(--color-ink-soft)]">
              {checklist.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </>
        )}
      </div>

     <div className={`space-y-6 rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 ${MODE_CLASSES.surfaceShadow}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-4 py-3">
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
        {prefillError && <p className="text-xs font-medium text-[color:var(--color-error)]">{prefillError}</p>}
        {prefilled && !prefillError && (
          <p className="-mt-2 text-xs font-medium text-[color:var(--color-ashoka)]">
            Filled from your DigiLocker-linked details below — feel free to edit if anything&apos;s off.
          </p>
        )}

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> {expressCopy.file.nameLabel}
          </label>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setPrefilled(false);
            }}
            className="mt-1.5 w-full max-w-sm rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
          />
          {attempted && !name.trim() && <p className="mt-1 text-xs font-medium text-[color:var(--color-error)]">Required.</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> {expressCopy.file.addressLabel}
          </label>
          <textarea
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              setPrefilled(false);
            }}
            rows={2}
            className="mt-1.5 w-full max-w-sm resize-y rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
          />
          {attempted && !address.trim() && <p className="mt-1 text-xs font-medium text-[color:var(--color-error)]">Required.</p>}
        </div>

        <div>
          <p className="text-sm font-medium text-[color:var(--color-ink)]">{expressCopy.file.bplLabel}</p>
          <div className="mt-1.5 flex gap-5 text-sm text-[color:var(--color-ink-soft)]">
            <label className="inline-flex items-center gap-1.5">
              <input type="radio" checked={isBpl === "yes"} onChange={() => setIsBpl("yes")} className="accent-[color:var(--color-navy)]" /> Yes
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="radio" checked={isBpl === "no"} onChange={() => setIsBpl("no")} className="accent-[color:var(--color-navy)]" /> No
            </label>
          </div>
          {isBpl === "yes" && (
            <p className="mt-1.5 rounded-lg border border-[color:var(--color-alert)]/20 bg-[color:var(--color-alert-soft)] px-3 py-2 text-xs text-[color:var(--color-alert)]">
              {expressCopy.file.bplNote}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">{expressCopy.file.attachmentsLabel}</label>
          {files.length > 0 && (
            <ul className="mt-1.5 space-y-1.5">
              {files.map((f, i) => (
                <li
                  key={`${f}-${i}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-1.5 text-xs text-[color:var(--color-ink-soft)]"
                >
                  <span className="truncate">{f}</span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    className="shrink-0 font-semibold text-[color:var(--color-error)] hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          {files.length < MAX_FILES && (
            <input
              type="file"
              accept={ACCEPTED_TYPES.join(",")}
              onChange={handleFile}
              className="mt-1.5 block text-sm text-[color:var(--color-ink-soft)] file:mr-3 file:rounded-full file:border-0 file:bg-[color:var(--color-navy-soft)] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[color:var(--color-navy)] hover:file:bg-[color:var(--color-navy)] hover:file:text-white"
            />
          )}
          <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">{expressCopy.file.attachmentsNote}</p>
          {fileError && <p className="mt-1 text-xs font-medium text-[color:var(--color-error)]">{fileError}</p>}
        </div>
      </div>

      {error && <p className="text-sm font-medium text-[color:var(--color-error)]">{error}</p>}

      <div className="flex justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-full border border-[color:var(--color-border-warm)] px-6 py-3 text-sm font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
        >
          Back
        </button>
        <button
          type="submit"
          disabled={saving || !canSubmit}
          className={`rounded-full px-6 py-3 text-sm font-semibold transition-colors ${
            saving || !canSubmit
              ? "bg-[color:var(--color-border-warm)] text-[color:var(--color-ink-faint)]"
              : "bg-[color:var(--color-navy)] text-white hover:bg-[color:var(--color-navy-hover)]"
          }`}
        >
          {saving ? "Saving…" : isBpl === "yes" ? expressCopy.file.ctaBpl : expressCopy.file.ctaFee}
        </button>
      </div>
    </form>
  );
}
