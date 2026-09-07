import type { Metadata } from "next";
import { Manrope, Noto_Sans, Noto_Sans_Devanagari, Noto_Sans_Kannada, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { ModeInitScript } from "@/components/bandwidth/ModeInitScript";
import { BandwidthRuntime } from "@/components/bandwidth/BandwidthRuntime";
import { ThemeInitScript } from "@/components/theme/ThemeInitScript";
import { LanguageInitScript } from "@/components/i18n/LanguageInitScript";
import { TextSizeInitScript } from "@/components/text-size/TextSizeInitScript";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import { TopUtilityBar } from "@/components/site-shell";
/**
 * REDESIGN PASS — font set replaced for Rich mode only. Inter (the
 * previous Rich body font) is dropped entirely since nothing still
 * references --font-inter after this change; Light mode's Georgia
 * stack in globals.css is untouched and never used next/font at all.
 *
 * Noto Sans Devanagari and Noto Sans Kannada are loaded alongside
 * Noto Sans (Latin) specifically because the footer's language
 * switcher offers Hindi and Kannada — all three are combined into one
 * font-family stack in globals.css's [data-mode="rich"] body rule, so
 * the browser falls through to a matching-weight glyph set per
 * character instead of silently substituting a mismatched system
 * font whenever the citizen switches language.
 */
const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["500", "600", "700", "800"],
});

const notoSans = Noto_Sans({
  subsets: ["latin"],
  variable: "--font-noto-sans",
  weight: ["400", "500", "600", "700"],
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-noto-devanagari",
  weight: ["400", "500", "600", "700"],
});

const notoSansKannada = Noto_Sans_Kannada({
  subsets: ["kannada"],
  variable: "--font-noto-kannada",
  weight: ["400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "RTI Guidance — Central Government",
  description: "An AI-powered citizen guidance layer for the Central Government RTI process.",
};

/**
 * LanguageProvider now wraps TopUtilityBar AND {children} together —
 * this is the fix for language switching needing a manual refresh.
 * Previously useLanguage() was a plain hook: TopUtilityBar, HeroSection,
 * and RtiQueryCard each held their own independent copy of `lang`, so
 * clicking a language button only updated TopUtilityBar's own state.
 * Wrapping both under one Provider means every consumer reads the
 * same shared value and re-renders together the instant it changes.
 *
 * Server Components (the page tree under {children}) can still be
 * passed as `children` into a Client Component boundary like
 * LanguageProvider — this is a supported React/Next.js pattern, not a
 * workaround; it does not force the whole page tree to become client
 * components.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${notoSans.variable} ${notoSansDevanagari.variable} ${notoSansKannada.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
            <body>
        <ModeInitScript />
        <ThemeInitScript />
        <LanguageInitScript />
        <TextSizeInitScript />
        <BandwidthRuntime />
        <LanguageProvider>
          <TopUtilityBar />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}