import Script from "next/script";

/**
 * components/text-size/TextSizeInitScript.tsx
 * Same flash-prevention pattern as the other Init scripts.
 * Defaults to "md" (100%, current look) when nothing is stored.
 */
const INLINE_SCRIPT = `
(function () {
  try {
    var stored = window.localStorage.getItem("rti-text-size");
    var size = (stored === "sm" || stored === "lg") ? stored : "md";
    document.documentElement.setAttribute("data-text-size", size);
  } catch (e) {
    document.documentElement.setAttribute("data-text-size", "md");
  }
})();
`;

export function TextSizeInitScript() {
  return (
    <Script id="text-size-init" strategy="beforeInteractive">
      {INLINE_SCRIPT}
    </Script>
  );
}