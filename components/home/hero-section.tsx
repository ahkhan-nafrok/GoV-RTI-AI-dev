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

/**
 * BUGFIX: the mobile background illustration was never actually
 * hidden on desktop. `lg:hidden` and `.hero-img-light`/`.hero-img-dark`
 * were on the SAME element. `.hero-img-light { display: block }` is
 * defined in globals.css AFTER `@import "tailwindcss"`, so at equal
 * specificity it wins the cascade over `lg:hidden`'s `display: none`
 * regardless of viewport — the media query was always losing. Fix:
 * `lg:hidden` now lives on a wrapping div with no competing custom
 * class, so there's no collision left to lose. The light/dark toggle
 * classes stay only on the children, scoped fully inside that
 * mobile-only wrapper.
 */
export function HeroSection({ children }: { children: React.ReactNode }) {
  return (
    <section className="hero-surface relative overflow-hidden border-b border-[color:var(--color-border-warm)]">
      <ChakraGlow className="pointer-events-none absolute -left-20 top-6 hidden h-[420px] w-[420px] text-[color:var(--color-navy)] opacity-[0.05] lg:block" />

      {/* Mobile: faded illustration behind the text. Wrapper carries
          lg:hidden; children only carry the light/dark toggle. */}
      <div className="pointer-events-none absolute -right-16 top-0 w-[85%] opacity-[0.14] lg:hidden">
        <Image
          src="/parliament-hero.png"
          alt=""
          width={1785}
          height={1035}
          priority
          className="hero-img-light w-full max-w-none"
        />
        <Image
          src="/parliament-hero-dark.png"
          alt=""
          width={1785}
          height={1035}
          priority
          className="hero-img-dark w-full max-w-none"
        />
      </div>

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

        {/* Desktop: full illustration in its own column. This block
            already had lg:hidden's opposite (hidden lg:block) on its
            own wrapper, separate from hero-img-light/dark — that's
            exactly why it never had this bug. */}
        <div className="relative hidden aspect-[1785/1035] lg:block">
          <Image
            src="/parliament-hero.png"
            alt="Illustration of the Sansad Bhavan, the Parliament of India"
            fill
            priority
            sizes="(min-width: 1024px) 45vw, 0px"
            className="hero-img-light max-w-none scale-110 object-contain"
          />
          <Image
            src="/parliament-hero-dark.png"
            alt="Illustration of the Sansad Bhavan, the Parliament of India"
            fill
            priority
            sizes="(min-width: 1024px) 45vw, 0px"
            className="hero-img-dark max-w-none scale-110 object-contain"
          />
        </div>
      </div>

      <div className="relative z-10 mx-auto -mt-2 max-w-7xl px-5 pb-12 sm:px-8 lg:-mt-8 lg:pb-16">
        {children}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-[color:var(--color-flag-saffron)] via-white to-[color:var(--color-ashoka)] opacity-60" />
    </section>
  );
}