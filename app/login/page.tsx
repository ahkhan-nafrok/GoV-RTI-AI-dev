"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { personas } from "@/lib/auth/personas";
import { IconShield } from "@/components/home/icons";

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
    <div className="mx-auto max-w-lg px-5 py-14">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-[color:var(--color-navy-soft)] text-[color:var(--color-navy)]">
          <IconShield className="size-5" />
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
      <p className="mt-3 text-sm leading-6 text-[color:var(--color-ink-soft)]">
        Your name and address are only needed at the point of actually filing — everything before this stayed
        anonymous.
      </p>

      <button
        type="button"
        onClick={startDigiLocker}
        className="mt-6 w-full rounded-xl border border-[color:var(--color-navy)] bg-[color:var(--color-navy-soft)] px-5 py-3.5 text-sm font-semibold text-[color:var(--color-navy)] transition-colors hover:bg-[color:var(--color-navy)] hover:text-white"
      >
        Sign in with DigiLocker
      </button>
      <p className="mt-1.5 text-xs text-[color:var(--color-ink-faint)]">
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
            className="rounded-xl border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-4 text-left transition-colors hover:border-[color:var(--color-navy)]"
          >
            <p className="font-semibold text-[color:var(--color-ink)]">{persona.name}</p>
            <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">{persona.address}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}