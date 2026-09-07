"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { getLinkedAccounts } from "@/lib/auth/digilocker-mock";
import { IconShield, IconLock, IconArrow } from "@/components/home/icons";
import { AppShell } from "@/components/site-shell";
import { MODE_CLASSES } from "@/components/ui";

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
    <AppShell>
      <div className="mx-auto max-w-lg py-6">
        <div
          className={`rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 sm:p-8 ${MODE_CLASSES.surfaceShadow}`}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--color-accent-blue)]/25 bg-[color:var(--color-accent-blue-soft)] px-3 py-1 text-xs font-semibold text-[color:var(--color-accent-blue)]">
            <IconLock className="size-3.5" />
            Secure demo authorization
          </span>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">
            Authorize DigiLocker access
          </h1>
          <p className="mt-2 text-sm leading-6 text-[color:var(--color-ink-soft)]">
            DigiLocker will share your selected profile&apos;s name and address with RTI Guidance to set up your
            applicant details.
          </p>
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-3.5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
              <IconLock className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[color:var(--color-ink)]">DigiLocker</p>
              <p className="truncate text-xs text-[color:var(--color-ink-faint)]">Your linked profile</p>
            </div>
          </div>
          <IconArrow className="size-4 shrink-0 rotate-90 text-[color:var(--color-ink-faint)] sm:rotate-0" />
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
              <IconShield className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[color:var(--color-ink)]">RTI Guidance</p>
              <p className="truncate text-xs text-[color:var(--color-ink-faint)]">Applicant profile</p>
            </div>
          </div>
        </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-[color:var(--color-ink-faint)]">
            Choose a linked account
          </p>
          <div className="mt-2.5 grid gap-2.5">
            {linkedAccounts.map((persona) => (
              <button
                key={persona.id}
                type="button"
                onClick={() => selectAccount(persona.id)}
                className="group interactive-lift flex items-center gap-3 rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-4 text-left transition-colors hover:border-[color:var(--color-navy)] hover:bg-[color:var(--color-navy-soft)]"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-sm font-bold text-[color:var(--color-navy)] group-hover:bg-[color:var(--color-navy)] group-hover:text-white">
                  {persona.name.charAt(0)}
                </span>
                <span className="min-w-0 flex-1">
                  <p className="font-semibold text-[color:var(--color-ink)]">{persona.name}</p>
                  <p className="mt-0.5 truncate text-sm text-[color:var(--color-ink-soft)]">{persona.address}</p>
                </span>
                <IconArrow className="size-4 shrink-0 text-[color:var(--color-ink-faint)] transition-transform group-hover:translate-x-1 group-hover:text-[color:var(--color-navy)]" />
              </button>
            ))}
          </div>

          <p className="mt-5 text-center text-xs leading-5 text-[color:var(--color-ink-faint)]">
            This is a prototype simulation — no real DigiLocker account, document, or personal data is accessed or
            shared.
          </p>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => router.push(`/login?returnTo=${encodeURIComponent(returnTo)}`)}
              className="rounded-full border border-[color:var(--color-border-warm)] px-5 py-2.5 text-sm font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:border-[color:var(--color-navy)] hover:text-[color:var(--color-navy)]"
            >
              Cancel and go back
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function DigiLockerConsentPage() {
  return (
    <Suspense fallback={null}>
      <DigiLockerConsentContent />
    </Suspense>
  );
}