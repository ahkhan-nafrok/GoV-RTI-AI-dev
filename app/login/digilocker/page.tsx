"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { getLinkedAccounts } from "@/lib/auth/digilocker-mock";
import { IconShield } from "@/components/home/icons";

/**
 * FIXED: this file was previously byte-identical to /login/page.tsx —
 * its own "Sign in with DigiLocker" button pointed at itself (a dead
 * loop), and its persona buttons POSTed to /api/auth/demo-login,
 * silently tagging every DigiLocker login as source: "demo". This is
 * now the actual mocked consent screen: same persona list, framed as
 * "linked accounts" (what a real DigiLocker consent screen would
 * return), POSTing to the callback route so source: "digilocker" is
 * recorded correctly — the one field this two-door design exists to
 * capture.
 */
function DigiLockerConsentContent() {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = params.get("returnTo") ?? "/";
  const linkedAccounts = getLinkedAccounts();

  async function selectAccount(personaId: string) {
    const res = await fetch("/api/auth/digilocker/callback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personaId }),
    });
    if (res.ok) router.push(returnTo);
  }

  return (
    <div className="mx-auto max-w-lg px-5 py-14">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconShield className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
            DigiLocker (simulated)
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">
            Allow RTI Guidance to access your Name and Address
          </h1>
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-[color:var(--color-ink-soft)]">
        Simulated for this demo — no real DigiLocker connection is made. Choose a linked account below.
      </p>

      <div className="mt-6 grid gap-2.5">
        {linkedAccounts.map((persona) => (
          <button
            key={persona.id}
            type="button"
            onClick={() => selectAccount(persona.id)}
            className="rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-4 text-left transition-colors hover:border-[color:var(--color-navy)]"
          >
            <p className="font-semibold text-[color:var(--color-ink)]">{persona.name}</p>
            <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">{persona.address}</p>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => router.push(`/login?returnTo=${encodeURIComponent(returnTo)}`)}
        className="mt-6 text-sm font-semibold text-[color:var(--color-ink-faint)] underline"
      >
        Cancel and go back
      </button>
    </div>
  );
}

export default function DigiLockerConsentPage() {
  return (
    <Suspense fallback={null}>
      <DigiLockerConsentContent />
    </Suspense>
  );
}