"use client";

import { useState } from "react";

const PRESET_CODES = ["7QXF2K", "M4RTB9", "K7WPD3", "9YHL6Z", "B3NQX8"];

function randomPreset(exclude?: string) {
  const pool = PRESET_CODES.filter((c) => c !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function CaptchaWidget({
  onVerifiedChange,
}: {
  onVerifiedChange?: (verified: boolean) => void;
}) {
  const [code, setCode] = useState(() => randomPreset());
  const [input, setInput] = useState("");
  const [touched, setTouched] = useState(false);

  const matches = input.trim().toUpperCase() === code;

  function refresh() {
    const next = randomPreset(code);
    setCode(next);
    setInput("");
    setTouched(false);
    onVerifiedChange?.(false);
  }

  function handleChange(v: string) {
    setInput(v);
    setTouched(true);
    onVerifiedChange?.(v.trim().toUpperCase() === code);
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-3">
        <svg
          width="150"
          height="46"
          viewBox="0 0 150 46"
          className="rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-navy-soft)]"
        >
          <line x1="0" y1="12" x2="150" y2="30" stroke="var(--color-navy)" strokeOpacity="0.12" strokeWidth="1" />
          <line x1="0" y1="34" x2="150" y2="8" stroke="var(--color-navy)" strokeOpacity="0.12" strokeWidth="1" />
          <line x1="20" y1="0" x2="40" y2="46" stroke="var(--color-navy)" strokeOpacity="0.08" strokeWidth="1" />
          {code.split("").map((ch, i) => (
            <text
              key={i}
              x={12 + i * 22}
              y={30}
              fontSize="22"
              fontFamily="Georgia, serif"
              fontWeight="bold"
              fill="var(--color-navy)"
              transform={`rotate(${(i % 2 === 0 ? -1 : 1) * (8 + (i % 3) * 4)} ${12 + i * 22} 24)`}
            >
              {ch}
            </text>
          ))}
        </svg>
        <button
          type="button"
          onClick={refresh}
          title="Refresh captcha"
          className="grid size-8 place-items-center rounded-full text-lg text-[color:var(--color-navy)] transition-colors hover:bg-[color:var(--color-navy-soft)]"
          aria-label="Refresh captcha"
        >
          {"\u27F3"}
        </button>
        <button
          type="button"
          title="Play audio captcha"
          className="grid size-8 place-items-center rounded-full text-base text-[color:var(--color-navy)] transition-colors hover:bg-[color:var(--color-navy-soft)]"
          aria-label="Play audio captcha"
          onClick={() => alert("Audio captcha (demo): the code is read aloud as \"" + code.split("").join(" ") + "\"")}
        >
          {"\u{1F50A}"}
        </button>
      </div>
      <p className="text-xs text-[color:var(--color-ink-faint)]">(All characters are case insensitive)</p>
      <div>
        <label className="block text-sm font-medium text-[color:var(--color-ink)]">
          <span className="text-[color:var(--color-error)]">*</span> Enter Security Code
        </label>
        <input
          value={input}
          onChange={(e) => handleChange(e.target.value)}
          className="mt-1.5 w-40 rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-3 py-2 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
        />
        {touched && !matches && (
          <p className="mt-1.5 text-xs font-medium text-[color:var(--color-error)]">
            Security code does not match. Please try again.
          </p>
        )}
      </div>
    </div>
  );
}