import Script from "next/script";

/**
 * components/i18n/LanguageInitScript.tsx
 *
 * Same flash-prevention pattern as ModeInitScript / ThemeInitScript,
 * for a third, independent attribute (data-lang). Defaults to "en"
 * when nothing is stored — first-time visitors always start in
 * English.
 */
const INLINE_SCRIPT = `
(function () {
  try {
    var stored = window.localStorage.getItem("rti-lang");
    var lang = (stored === "hi" || stored === "kn") ? stored : "en";
    document.documentElement.setAttribute("data-lang", lang);
    document.documentElement.setAttribute("lang", lang);
  } catch (e) {
    document.documentElement.setAttribute("data-lang", "en");
    document.documentElement.setAttribute("lang", "en");
  }
})();
`;

export function LanguageInitScript() {
  return (
    <Script id="language-init" strategy="beforeInteractive">
      {INLINE_SCRIPT}
    </Script>
  );
}