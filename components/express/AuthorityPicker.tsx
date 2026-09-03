"use client";

import { useState } from "react";
import { authorities } from "@/lib/authorities/authorities";
import { searchAuthorities, getAuthorityById } from "@/lib/authorities/search";
import type { Authority } from "@/lib/validation/schema";

/**
 * Extracted out of the old inline AuthorityDropdown in the draft page.
 * Same underlying searchAuthorities()/authorities data Guided's
 * AuthorityBrowser uses — deliberately different chrome and framing:
 * this is styled as a primary form field (closed dropdown, search on
 * open), not a "here's an alternative to the AI pick" card, because in
 * Express manual selection IS the only path, not a fallback.
 */
export function AuthorityPicker({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (authority: Authority) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = selectedId ? getAuthorityById(selectedId) : null;
  const results = query.trim().length > 0 ? searchAuthorities(query.trim(), 8) : authorities;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 rounded border border-slate-300 bg-white px-4 py-3 text-left text-sm transition-colors hover:border-teal-600"
      >
        <span className={selected ? "font-semibold text-slate-900" : "text-slate-400"}>
          {selected ? selected.name : "Search or select an authority"}
        </span>
        <span className="text-xs text-slate-400">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 p-2.5">
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by ministry, department, or topic"
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div className="max-h-64 overflow-y-auto p-1.5">
            {results.length === 0 && <p className="px-2 py-3 text-sm text-slate-400">No authorities match.</p>}
            {results.map((authority) => (
              <button
                key={authority.id}
                type="button"
                onClick={() => {
                  onSelect(authority);
                  setOpen(false);
                  setQuery("");
                }}
                className={`block w-full rounded px-3 py-2.5 text-left text-sm transition-colors hover:bg-teal-50 ${
                  authority.id === selectedId ? "bg-teal-50" : ""
                }`}
              >
                <p className="font-semibold text-slate-900">{authority.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {authority.ministry}
                  {authority.department ? ` — ${authority.department}` : ""}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}