"use client";

import { useState } from "react";

/**
 * Visual-only fake captcha.
 *
 * Decision on record: this does NOT generate real distorted text server-side.
 * It picks from a small preset pool of pre-baked "distorted" strings and
 * renders them as skewed/rotated SVG glyphs so it LOOKS like the real
 * rtionline.gov.in captcha_code_file.php image. Refresh just swaps to the
 * next preset. Validation is a plain client-side string match — this is a
 * demo prop, not a bot-defense mechanism. Do not wire this to a real
 * captcha service; that was explicitly descoped.
 */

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
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <svg
          width="150"
          height="46"
          viewBox="0 0 150 46"
          className="rounded border border-[#999] bg-[#f0f0f0]"
        >
          <rect width="150" height="46" fill="#f0f0f0" />
          {/* noise lines */}
          <line x1="0" y1="12" x2="150" y2="30" stroke="#c9c9c9" strokeWidth="1" />
          <line x1="0" y1="34" x2="150" y2="8" stroke="#c9c9c9" strokeWidth="1" />
          <line x1="20" y1="0" x2="40" y2="46" stroke="#d6d6d6" strokeWidth="1" />
          {code.split("").map((ch, i) => (
            <text
              key={i}
              x={12 + i * 22}
              y={30}
              fontSize="22"
              fontFamily="Georgia, serif"
              fontWeight="bold"
              fill="#333"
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
          className="text-[18px] text-[#1a4b8b]"
          aria-label="Refresh captcha"
        >
          ⟳
        </button>
        <button
          type="button"
          title="Play audio captcha"
          className="text-[16px] text-[#1a4b8b]"
          aria-label="Play audio captcha"
          onClick={() => alert(`Audio captcha (demo): the code is read aloud as "${code.split("").join(" ")}"`)}
        >
          🔊
        </button>
      </div>
      <p className="text-[10px] text-[#666]">(All characters are case insensitive)</p>
      <div>
        <label className="block text-[12px]">
          <span className="text-[#8b1a1a]">*</span> Enter Security Code
        </label>
        <input
          value={input}
          onChange={(e) => handleChange(e.target.value)}
          className="mt-1 w-40 rounded border border-[#999] px-2 py-1 text-[13px]"
        />
        {touched && !matches && (
          <p className="mt-1 text-[11px] text-[#8b1a1a]">Security code does not match. Please try again.</p>
        )}
      </div>
    </div>
  );
}
