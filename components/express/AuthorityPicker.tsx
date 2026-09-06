"use client";

import { useState } from "react";
import { authorities } from "@/lib/authorities/authorities";
import { searchAuthorities, getAuthorityById } from "@/lib/authorities/search";
import type { Authority } from "@/lib/validation/schema";

/**
 * RESTYLED onto shared --color-* tokens (Option A unification). Same
 * underlying searchAuthorities()/authorities data Guided's
 * AuthorityBrowser uses — still deliberately different chrome (closed
 * dropdown, primary form field) since in Express manual selection is
 * the only path, not a fallback next to an AI pick. No logic changed.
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
        className="flex w-full items-center justify-between gap-3 rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] px-4 py-3 text-left text-sm transition-colors hover:border-[color:var(--color-navy)]"
      >
        <span className={selected ? "font-semibold text-[color:var(--color-ink)]" : "text-[color:var(--color-ink-faint)]"}>
          {selected ? selected.name : "Search or select an authority"}
        </span>
        <span className="text-xs text-[color:var(--color-ink-faint)]">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] shadow-lg">
          <div className="border-b border-[color:var(--color-border-warm)] p-2.5">
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by ministry, department, or topic"
              className="w-full rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] px-3 py-2 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
            />
          </div>
          <div className="max-h-64 overflow-y-auto p-1.5">
            {results.length === 0 && <p className="px-2 py-3 text-sm text-[color:var(--color-ink-faint)]">No authorities match.</p>}
            {results.map((authority) => (
              <button
                key={authority.id}
                type="button"
                onClick={() => {
                  onSelect(authority);
                  setOpen(false);
                  setQuery("");
                }}
                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-[color:var(--color-navy-soft)] ${
                  authority.id === selectedId ? "bg-[color:var(--color-navy-soft)]" : ""
                }`}
              >
                <p className="font-semibold text-[color:var(--color-ink)]">{authority.name}</p>
                <p className="mt-0.5 text-xs text-[color:var(--color-ink-faint)]">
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
