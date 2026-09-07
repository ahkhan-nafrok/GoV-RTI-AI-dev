import Script from "next/script";

/**
 * components/theme/ThemeInitScript.tsx
 *
 * Same flash-prevention pattern as components/bandwidth/ModeInitScript.tsx,
 * for a completely separate attribute (data-theme, not data-mode).
 * Defaults to "light" when nothing is stored yet — first-time visitors
 * always start in Light per product decision, never OS preference.
 */
const INLINE_SCRIPT = `
(function () {
  try {
    var stored = window.localStorage.getItem("rti-theme");
    document.documentElement.setAttribute("data-theme", stored === "dark" ? "dark" : "light");
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "light");
  }
})();
`;

export function ThemeInitScript() {
  return (
    <Script id="theme-init" strategy="beforeInteractive">
      {INLINE_SCRIPT}
    </Script>
  );
}