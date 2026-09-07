"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { personas } from "@/lib/auth/personas";
import { IconShield, IconArrow } from "@/components/home/icons";
import { AppShell } from "@/components/site-shell";
import { MODE_CLASSES } from "@/components/ui";

function LoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = params.get("returnTo") ?? "/";

  async function loginAsDemo(personaId: string) {
    const res = await fetch("/api/auth/demo-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personaId }),
    });
    if (res.ok) router.push(returnTo);
  }

  function startDigiLocker() {
    router.push(`/login/digilocker?returnTo=${encodeURIComponent(returnTo)}`);
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-lg py-6">
        <div
          className={`rounded-2xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-6 sm:p-8 ${MODE_CLASSES.surfaceShadow}`}
        >
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
              <IconShield className="size-5.5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--color-saffron)]">
                One last step
              </p>
              <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[color:var(--color-ink)]">
                Sign in to file
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-6 text-[color:var(--color-ink-soft)]">
            Your name and address are only needed at the point of actually filing — everything before this stayed
            anonymous.
          </p>

          <button
            type="button"
            onClick={startDigiLocker}
            className="gradient-cta-btn interactive-lift mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-white transition-colors"
          >
            <IconShield className="size-4" />
            Sign in with DigiLocker
          </button>
          <p className="mt-1.5 text-center text-xs text-[color:var(--color-ink-faint)]">
            Simulated for this demo — no real DigiLocker connection is made.
          </p>

          <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-[color:var(--color-ink-faint)]">
            <span className="h-px flex-1 bg-[color:var(--color-border-warm)]" />
            or
            <span className="h-px flex-1 bg-[color:var(--color-border-warm)]" />
          </div>

          <p className="text-sm font-semibold text-[color:var(--color-ink)]">Continue with a demo account</p>
          <div className="mt-3 grid gap-2.5">
            {personas.map((persona) => (
              <button
                key={persona.id}
                type="button"
                onClick={() => loginAsDemo(persona.id)}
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
        </div>
      </div>
    </AppShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}