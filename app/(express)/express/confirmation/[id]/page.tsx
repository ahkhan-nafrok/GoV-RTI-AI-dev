"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { ExpressSiteShell } from "@/components/express/ExpressSiteShell";
import { expressCopy } from "@/lib/content/express-copy";

function ConfirmationContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "done"; registrationNumber: string }
  >({ status: "loading" });

  useEffect(() => {
    fetch(`/api/express/file/${id}`, { method: "POST" })
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401) {
          router.replace(`/login?returnTo=${encodeURIComponent(`/express/file/${id}`)}`);
          return;
        }
        if (!res.ok) {
          setState({ status: "error", message: json.error ?? "We couldn't file this. Please try again." });
          return;
        }
        setState({ status: "done", registrationNumber: json.registrationNumber });
      })
      .catch(() => setState({ status: "error", message: "We couldn't file this. Please try again." }));
  }, [id, router]);

  return (
    <ExpressSiteShell stage="filed">
      {state.status === "loading" && <p className="text-sm text-slate-500">Filing…</p>}
      {state.status === "error" && <p className="text-sm font-medium text-red-600">{state.message}</p>}
      {state.status === "done" && (
        <div className="max-w-md rounded border border-teal-200 bg-teal-50 p-6 text-center">
          <p className="text-lg font-bold text-slate-900">{expressCopy.confirmation.heading}</p>
          <p className="mt-2 text-sm text-slate-600">{expressCopy.confirmation.demoNotice}</p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            {expressCopy.confirmation.registrationLabel}
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-teal-800">{state.registrationNumber}</p>
          <div className="mt-5 flex justify-center gap-3">
            <a href="/view-status" className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700">
              {expressCopy.confirmation.trackStatus}
            </a>
            <a href="/" className="rounded-full bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white">
              {expressCopy.confirmation.home}
            </a>
          </div>
        </div>
      )}
    </ExpressSiteShell>
  );
}

export default function ExpressConfirmationPage() {
  return (
    <Suspense fallback={null}>
      <ConfirmationContent />
    </Suspense>
  );
}