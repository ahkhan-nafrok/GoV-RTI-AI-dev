/**
 * lib/i18n/useLanguage.ts
 *
 * The real implementation moved to LanguageProvider.tsx (Context-based,
 * fixes the "language doesn't update without refresh" bug — see that
 * file's comment for the full explanation). This file re-exports so
 * every existing `import { useLanguage } from "@/lib/i18n/useLanguage"`
 * in hero-section.tsx, rti-query-card.tsx, and site-shell.tsx keeps
 * working with zero changes to those files.
 */
export { useLanguage } from "./LanguageProvider";