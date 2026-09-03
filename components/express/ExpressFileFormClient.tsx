// components/express/ExpressFileFormClient.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { expressCopy } from "@/lib/content/express-copy";
import { IconDraft, IconShield } from "@/components/home/icons";

const MAX_FILES = 3;
const ACCEPTED_TYPES = [".pdf", ".jpg", ".jpeg", ".png"];

/**
 * No AI here at all — no "see reference questions", no "check my
 * wording". Express doesn't enhance the citizen's own writing at any
 * point past the authority-fit check; this step is pure data entry.
 *
 * citizenName eyebrow added to match Official's file-rti-form-client.tsx
 * exactly ("SIGNED IN AS X" above the heading) — this is the one
 * Express page where a session genuinely exists, unlike Draft/Check.
 */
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
      const res = await fetch("/api/citizen/me");
      const json = await res.json();
      if (res.status === 401) {
        router.push(`/login?returnTo=${encodeURIComponent(`/express/file/${draftId}`)}`);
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
      const res = await fetch(`/api/express/file/${draftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicantName: name,
          applicantAddress: address,
          isBpl: isBpl === "yes",
          fileNames: files,
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        router.push(`/login?returnTo=${encodeURIComponent(`/express/file/${draftId}`)}`);
        return;
      }
      if (!res.ok) {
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
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-700">
          <IconDraft className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">
            Signed in as {citizenName}
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">{expressCopy.file.heading}</h1>
        </div>
      </div>
      <p className="text-sm leading-6 text-slate-600">
        Fill in your own applicant details below. Nothing here is auto-drafted for you.
      </p>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {expressCopy.file.filingWithLabel}
        </p>
        <p className="mt-1 text-sm font-semibold text-slate-900">{authorityName}</p>
        {checklist.length > 0 && (
          <>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              {expressCopy.file.haveReadyLabel}
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-slate-600">
              {checklist.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3">
          <p className="text-xs leading-5 text-slate-600">
            You&apos;re signed in — we can fill your name and address for you, or you can type them yourself
            below.
          </p>
          <button
            type="button"
            onClick={prefillFromDigiLocker}
            disabled={prefilling}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-teal-700 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-700 hover:text-white disabled:opacity-60"
          >
            <IconShield className="size-3.5" />
            {prefilling ? "Fetching…" : prefilled ? "Refetched from DigiLocker" : "Prefill with DigiLocker"}
          </button>
        </div>
        {prefillError && <p className="text-xs font-medium text-red-600">{prefillError}</p>}
        {prefilled && !prefillError && (
          <p className="-mt-2 text-xs font-medium text-teal-700">
            Filled from your DigiLocker-linked details below — feel free to edit if anything&apos;s off.
          </p>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-900">
            <span className="text-red-600">*</span> {expressCopy.file.nameLabel}
          </label>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setPrefilled(false);
            }}
            className="mt-1.5 w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
          />
          {attempted && !name.trim() && <p className="mt-1 text-xs font-medium text-red-600">Required.</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-900">
            <span className="text-red-600">*</span> {expressCopy.file.addressLabel}
          </label>
          <textarea
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              setPrefilled(false);
            }}
            rows={2}
            className="mt-1.5 w-full max-w-sm resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
          />
          {attempted && !address.trim() && <p className="mt-1 text-xs font-medium text-red-600">Required.</p>}
        </div>

        <div>
          <p className="text-sm font-medium text-slate-900">{expressCopy.file.bplLabel}</p>
          <div className="mt-1.5 flex gap-5 text-sm text-slate-700">
            <label className="inline-flex items-center gap-1.5">
              <input type="radio" checked={isBpl === "yes"} onChange={() => setIsBpl("yes")} className="accent-teal-700" /> Yes
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="radio" checked={isBpl === "no"} onChange={() => setIsBpl("no")} className="accent-teal-700" /> No
            </label>
          </div>
          {isBpl === "yes" && (
            <p className="mt-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {expressCopy.file.bplNote}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-900">{expressCopy.file.attachmentsLabel}</label>
          {files.length > 0 && (
            <ul className="mt-1.5 space-y-1.5">
              {files.map((f, i) => (
                <li
                  key={`${f}-${i}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600"
                >
                  <span className="truncate">{f}</span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    className="shrink-0 font-semibold text-red-600 hover:underline"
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
              className="mt-1.5 block text-sm text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-teal-700 hover:file:bg-teal-700 hover:file:text-white"
            />
          )}
          <p className="mt-1 text-xs text-slate-400">{expressCopy.file.attachmentsNote}</p>
          {fileError && <p className="mt-1 text-xs font-medium text-red-600">{fileError}</p>}
        </div>
      </div>

      {error && <p className="text-sm font-medium text-red-600">{error}</p>}

      <div className="flex justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-600 transition-colors hover:border-teal-700 hover:text-teal-700"
        >
          Back
        </button>
        <button
          type="submit"
          disabled={saving || !canSubmit}
          className={`rounded-full px-6 py-3 text-sm font-semibold transition-colors ${
            saving || !canSubmit
              ? "bg-slate-200 text-slate-400"
              : "bg-teal-700 text-white hover:bg-teal-800"
          }`}
        >
          {saving ? "Saving…" : isBpl === "yes" ? expressCopy.file.ctaBpl : expressCopy.file.ctaFee}
        </button>
      </div>
    </form>
  );
}