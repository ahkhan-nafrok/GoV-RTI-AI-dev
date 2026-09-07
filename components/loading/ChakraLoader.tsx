/**
 * components/loading/ChakraLoader.tsx
 *
 * REPLACES TricolorSpinner.tsx — tricolor bands removed per request,
 * keeping only the rotating 24-spoke Ashoka Chakra plus an
 * indeterminate progress bar underneath (replacing the earlier
 * "Loading…" text caption).
 *
 * Chakra color: now `currentColor` driven by --color-navy via a
 * className, not the earlier hardcoded #0b2f8a flag-blue. That
 * hardcoding existed only because the chakra needed to visually match
 * the literal flag alongside the tricolor bands — with those gone,
 * there's no reason to keep a color that won't adapt to dark theme.
 * This now behaves like every other icon in the app (ChakraMark,
 * ChakraGlow): tokenized, theme-aware.
 *
 * Progress bar reuses the existing global `.shimmer-bar` keyframe
 * (shimmerSlide) already defined in globals.css — no new animation
 * needed, same sliding-highlight motion already used elsewhere in
 * this codebase for indeterminate states.
 */
export function ChakraLoader() {
  return (
    <div className="chakra-loader" role="presentation">
      <svg viewBox="0 0 40 40" className="chakra-loader__wheel text-[color:var(--color-navy)]" aria-hidden="true">
        <circle cx="20" cy="20" r="17" stroke="currentColor" strokeWidth="1.4" fill="none" />
        <circle cx="20" cy="20" r="2" fill="currentColor" />
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i * 15 * Math.PI) / 180;
          const x2 = Number((20 + 15.5 * Math.sin(angle)).toFixed(4));
          const y2 = Number((20 - 15.5 * Math.cos(angle)).toFixed(4));
          return (
            <line
              key={i}
              x1="20"
              y1="20"
              x2={x2}
              y2={y2}
              stroke="currentColor"
              strokeWidth="0.9"
            />
          );
        })}
      </svg>

      <div className="chakra-loader__track" aria-hidden="true">
        <span className="chakra-loader__fill shimmer-bar" />
      </div>
    </div>
  );
}