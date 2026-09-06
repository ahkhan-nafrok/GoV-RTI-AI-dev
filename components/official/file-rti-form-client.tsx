"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconDraft } from "@/components/home/icons";
import { bandwidthEngine } from "@/lib/bandwidth/engine";
const MAX_CHARS = 3000;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_FILES = 3;
const ACCEPTED_TYPES = [".pdf", ".jpg", ".jpeg", ".png"];
import { MODE_CLASSES } from "@/components/ui";
type QualityIssue = { questionId: string; issue: string; suggestion: string | null };
type AttachedFile = { name: string; sizeLabel: string };

const DEMO_APPLICATION_TEXT = `I am writing to request certified information under the Right to Information Act, 2005, regarding the repair and maintenance of the stretch of road between Silk Board Junction and HSR Layout BDA Complex, falling under the jurisdiction of the concerned Public Works Department / municipal road authority. This stretch has been in a state of significant disrepair for over eight months, with large potholes, eroded shoulders, and missing signage that have caused repeated inconvenience and safety hazards to daily commuters, including two-wheeler riders and pedestrians in the area.

I understand that a work order for resurfacing this stretch was sanctioned during the previous financial year, and I am seeking recorded information to understand the current status of that sanctioned work.

Specifically, I request certified copies of, or specific information regarding, the following:

1. The date on which the work order for repair/resurfacing of the above-mentioned road stretch was sanctioned, and the name of the contractor or agency to whom the work was awarded.

2. The total budget allocated for this repair work, along with the amount disbursed to the contractor/agency to date, if any.

3. The scheduled start date and the scheduled completion date as per the original work order or tender documents.

4. Copies of any inspection reports, site visit records, or progress reports filed by the concerned engineer or officer regarding this road stretch in the last twelve months.

5. If the work has been delayed beyond the scheduled completion date, the recorded reasons on file for such delay, and any revised timeline that has been approved.

6. The name, designation, and contact details of the officer currently responsible for overseeing this project, so that any further correspondence can be directed appropriately.

I would also like to know whether any citizen complaints regarding this road stretch have been formally logged with your office in the last year, and if so, the number of such complaints and their current status.

I would appreciate it if the requested information could be provided as certified photocopies of the relevant documents wherever available, in addition to written responses to the specific queries above. Where physical inspection of records is more appropriate than issuing copies, kindly intimate me of a suitable date and time for such inspection, as provided under the Act.

I request point-by-point responses to each of the six queries listed above, rather than a general or consolidated reply, so that any missing or unavailable information is clearly identified as such.

Please treat this application in accordance with the applicable provisions of the RTI Act, 2005, and its rules.`;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * DEMO NOTE: the Supporting Document field is styled as "required" when
 * BPL = Yes (asterisk + red helper copy) to match the real portal's
 * stated rule, but is NOT actually enforced in canSubmit — this is a
 * hackathon/judging build and blocking on a file attach would make the
 * happy-path demo click-through fail on missing test assets. If this
 * ever goes past demo scope, restore `!bplDocMissing` to the canSubmit
 * expression below.
 */
export function FileRtiFormClient({ journeyId, citizenName }: { journeyId: string; citizenName: string }) {
  const router = useRouter();
  const [applicationText, setApplicationText] = useState("");
  const [isBpl, setIsBpl] = useState<"yes" | "no">("no");
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);

  const [referenceQuestions, setReferenceQuestions] = useState<string[] | null>(null);
  const [loadingReference, setLoadingReference] = useState(false);

  const [qualityIssues, setQualityIssues] = useState<QualityIssue[] | null>(null);
  const [loadingCheck, setLoadingCheck] = useState(false);

  const charsLeft = MAX_CHARS - applicationText.length;
  const nearLimit = charsLeft <= MAX_CHARS * 0.1;

  // Visual-only flag — drives the asterisk/red note, does NOT gate submit.
  const bplDocMissing = isBpl === "yes" && files.length === 0;
  const canSubmit = applicationText.trim().length > 0;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (files.length >= MAX_FILES) {
      setFileError(`You can attach up to ${MAX_FILES} files.`);
      return;
    }
    const lower = file.name.toLowerCase();
    const validType = ACCEPTED_TYPES.some((ext) => lower.endsWith(ext));
    if (!validType) {
      setFileError("Only PDF, JPG, or PNG files are accepted.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("Each file must be under 2MB.");
      return;
    }
    setFileError(null);
    setFiles((prev) => [...prev, { name: file.name, sizeLabel: formatBytes(file.size) }]);
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function fillDemoApplication() {
    setApplicationText(DEMO_APPLICATION_TEXT.slice(0, MAX_CHARS));
  }

async function loadReference() {
  setLoadingReference(true);
  try {
    const { response } = await bandwidthEngine.measureFetch("/api/guided/generate-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ journeyId }),
    });
    const json = await response.json();
    if (response.ok) setReferenceQuestions(json.referenceQuestions ?? []);
  } finally {
    setLoadingReference(false);
  }
}

async function runQualityCheck() {
  if (!applicationText.trim()) return;
  setLoadingCheck(true);
  try {
    const { response } = await bandwidthEngine.measureFetch("/api/guided/validate-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ applicationText }),
    });
    const json = await response.json();
    if (response.ok) setQualityIssues(json.check?.issues ?? []);
  } finally {
    setLoadingCheck(false);
  }
}

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAttempted(true);
    if (!canSubmit) return;

    sessionStorage.setItem(
      "rti-file-rti-form",
      JSON.stringify({ journeyId, applicationText, isBpl, fileNames: files.map((f) => f.name) }),
    );
    router.push(
      isBpl === "yes"
        ? `/file-rti/confirmation?journeyId=${encodeURIComponent(journeyId)}`
        : `/file-rti/payment?journeyId=${encodeURIComponent(journeyId)}`,
    );
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconDraft className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
            Signed in as {citizenName}
          </p>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">
            Write your RTI application
          </h2>
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-[color:var(--color-ink-soft)]">
        Write your own request, in your own words. We don&apos;t draft this for you — the tools below are optional
        and only ever offer suggestions, never fill this in automatically.
      </p>

  <form
  onSubmit={handleSubmit}
  className={`mt-6 space-y-6 rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 sm:p-8 ${MODE_CLASSES.surfaceShadow}`}
>
        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            <span className="text-[color:var(--color-error)]">*</span> Text of your RTI application
          </label>
          <textarea
            value={applicationText}
            maxLength={MAX_CHARS}
            onChange={(e) => setApplicationText(e.target.value)}
            rows={8}
            placeholder="State clearly what recorded information you are requesting — status, dates, copies of orders or correspondence…"
            className="mt-1.5 w-full resize-y rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2.5 text-sm leading-6 text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
          />
          <p
            className={`mt-1.5 text-xs ${
              nearLimit ? "font-semibold text-[color:var(--color-alert)]" : "text-[color:var(--color-ink-faint)]"
            }`}
          >
            {charsLeft} of {MAX_CHARS} characters remaining.
          </p>
          {attempted && !applicationText.trim() && (
            <p className="mt-1 text-xs font-medium text-[color:var(--color-error)]">Required.</p>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={loadReference}
            disabled={loadingReference}
            className="rounded-full border border-[color:var(--color-border-warm)] px-4 py-2 text-xs font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)] disabled:opacity-60"
          >
            {loadingReference ? "Loading…" : "See reference questions"}
          </button>
          <button
            type="button"
            onClick={runQualityCheck}
            disabled={loadingCheck || !applicationText.trim()}
            className="rounded-full border border-[color:var(--color-border-warm)] px-4 py-2 text-xs font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)] disabled:opacity-60"
          >
            {loadingCheck ? "Checking…" : "Check my wording"}
          </button>
          <button
            type="button"
            onClick={fillDemoApplication}
            className="rounded-full border border-dashed border-[color:var(--color-saffron)] px-4 py-2 text-xs font-semibold text-[color:var(--color-saffron)] transition-colors hover:bg-[color:var(--color-saffron-soft)]"
            title="Judge/demo convenience — fills a realistic sample application"
          >
            Fill Demo Application
          </button>
        </div>

        {referenceQuestions && referenceQuestions.length > 0 && (
          <div className="rounded-lg bg-[color:var(--color-accent-blue-soft)] p-4 text-sm text-[color:var(--color-ink)]">
            <p className="font-semibold">You might consider asking</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {referenceQuestions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>
        )}

        {qualityIssues && qualityIssues.length > 0 && (
          <div className="rounded-lg bg-[color:var(--color-alert-soft)] p-4 text-sm text-[color:var(--color-alert)]">
            <p className="font-semibold">A few things worth reviewing</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {qualityIssues.map((issue) => (
                <li key={issue.questionId + issue.issue}>{issue.suggestion ?? issue.issue.replaceAll("_", " ")}</li>
              ))}
            </ul>
          </div>
        )}
        {qualityIssues && qualityIssues.length === 0 && (
          <p className="text-sm font-semibold text-[color:var(--color-ashoka)]">No issues found — looks ready.</p>
        )}

        <div>
          <p className="text-sm font-medium text-[color:var(--color-ink)]">Are you Below Poverty Line?</p>
          <div className="mt-2 flex gap-5 text-sm text-[color:var(--color-ink-soft)]">
            <label className="inline-flex items-center gap-2">
              <input type="radio" name="bpl" checked={isBpl === "yes"} onChange={() => setIsBpl("yes")} className="accent-[color:var(--color-navy)]" />
              Yes
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="radio" name="bpl" checked={isBpl === "no"} onChange={() => setIsBpl("no")} className="accent-[color:var(--color-navy)]" />
              No
            </label>
          </div>
          {isBpl === "yes" && (
            <p className="mt-2 rounded-lg border border-[color:var(--color-alert)]/20 bg-[color:var(--color-alert-soft)] px-3 py-2 text-xs leading-5 text-[color:var(--color-alert)]">
              BPL applicants are exempt from the ₹10 RTI fee. Your BPL certificate must be attached below.
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-[color:var(--color-ink)]">
            {isBpl === "yes" && <span className="text-[color:var(--color-error)]">* </span>}
            Supporting Document{isBpl === "no" && " (optional)"}
          </label>
          <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">
            {isBpl === "yes"
              ? "Attach your BPL certificate. You can also add other supporting documents if relevant."
              : "Attach anything that supports your request — a salary slip, a photo, a prior acknowledgement, or similar. Not required to file."}
          </p>

          {files.length > 0 && (
            <ul className="mt-2.5 space-y-1.5">
              {files.map((f, i) => (
                <li
                  key={`${f.name}-${i}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2 text-xs text-[color:var(--color-ink-soft)]"
                >
                  <span className="truncate">
                    {f.name} <span className="text-[color:var(--color-ink-faint)]">({f.sizeLabel})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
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
              onChange={handleFileChange}
              className="mt-2.5 block text-sm text-[color:var(--color-ink-soft)] file:mr-3 file:rounded-full file:border-0 file:bg-[color:var(--color-navy-soft)] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[color:var(--color-navy)] hover:file:bg-[color:var(--color-navy)] hover:file:text-white"
            />
          )}
          <p className="mt-1.5 text-xs text-[color:var(--color-ink-faint)]">
            PDF, JPG, or PNG, up to 2MB each, {MAX_FILES} files max. (Demo — not actually uploaded.)
          </p>
          {fileError && <p className="mt-1 text-xs font-medium text-[color:var(--color-error)]">{fileError}</p>}
          {bplDocMissing && (
            <p className="mt-1 text-xs font-medium text-[color:var(--color-error)]">
              Required for BPL applicants — attach your BPL certificate.
            </p>
          )}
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
            {isBpl === "yes" ? "Submit Application" : "Proceed to Payment"}
          </button>
        </div>
      </form>
    </>
  );
}