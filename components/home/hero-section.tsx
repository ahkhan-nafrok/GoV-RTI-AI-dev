import Image from "next/image";
import { IconShield } from "./icons";
import { GuidedCtaButton } from "@/components/home/guided-cta-button";
import { ExpressCtaButton } from "@/components/home/express-cta-button";

function ChakraGlow(props: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={props.className} aria-hidden="true">
      <circle cx="100" cy="100" r="96" stroke="currentColor" strokeWidth="1.5" fill="none" />
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i * 22.5 * Math.PI) / 180;
        const x2 = 100 + 88 * Math.sin(angle);
        const y2 = 100 - 88 * Math.cos(angle);
        return <line key={i} x1="100" y1="100" x2={x2} y2={y2} stroke="currentColor" strokeWidth="1" />;
      })}
    </svg>
  );
}

export function HeroSection({ children }: { children: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-[color:var(--color-border-warm)] bg-gradient-to-b from-[color:var(--color-paper-blue)] to-[color:var(--color-paper)]">
      <ChakraGlow className="pointer-events-none absolute -left-20 top-6 hidden h-[420px] w-[420px] text-[color:var(--color-navy)] opacity-[0.05] lg:block" />

      {/* Mobile: faded illustration behind the text */}
      <Image
        src="/parliament-hero.png"
        alt=""
        width={1785}
        height={1035}
        priority
        className="pointer-events-none absolute -right-16 top-0 w-[85%] max-w-none opacity-[0.14] lg:hidden"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-5 pb-10 pt-12 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-6 lg:pb-16 lg:pt-16">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[color:var(--color-saffron)]">
            Right to Information
          </p>
          <h1 className="mt-3 max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight text-[color:var(--color-ink)] sm:text-5xl">
            Know what information you can ask for.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-[color:var(--color-ink-soft)] sm:text-lg">
            We help you understand who to ask, what you can ask for, and how to draft your RTI request the right way.
          </p>
          <p className="mt-5 flex items-center gap-2 text-sm font-medium text-[color:var(--color-ink)]">
            <IconShield className="size-5 text-[color:var(--color-ashoka)]" />
            Guidance in simple language. Built for every Indian citizen.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <GuidedCtaButton />
            <ExpressCtaButton />
          </div>
        </div>

        {/* Desktop: full illustration in its own column */}
        <div className="relative hidden lg:block">
          <Image
            src="/parliament-hero.png"
            alt="Illustration of the Sansad Bhavan, the Parliament of India"
            width={1785}
            height={1035}
            priority
            className="w-full max-w-none scale-110"
          />
        </div>
      </div>

      <div className="relative z-10 mx-auto -mt-2 max-w-7xl px-5 pb-12 sm:px-8 lg:-mt-8 lg:pb-16">
        {children}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-[color:var(--color-saffron)] via-white to-[color:var(--color-ashoka)] opacity-60" />
    </section>
  );
}