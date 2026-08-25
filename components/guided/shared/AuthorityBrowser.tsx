"use client";

import { useMemo, useState } from "react";
import { authorities } from "@/lib/authorities/authorities";
import { searchAuthorities } from "@/lib/authorities/search";
import { guidedCopy } from "@/lib/content/guided-copy";
import type { Authority } from "@/lib/validation/schema";

/**
 * Fallback path for when AI authority matching returns noConfidentMatch
 * (or the citizen just wants to look for themselves). Pure client-side
 * search over the SAME curated dataset the AI matcher chooses from —
 * lib/authorities/search.ts has no server-only dependencies, so it's
 * safe to call directly in a client component, same pattern already
 * used for getAuthorityById in AuthorityStep and getChannelByCategory
 * in GrievanceRedirectStep.
 *
 * Nothing here is AI-selected or AI-invented — the citizen is choosing
 * directly from the curated list, which is why the resulting candidate
 * gets confidence: "low" and a reason string that says exactly that,
 * not a fabricated AI justification.
 */
export function AuthorityBrowser({ onSelect }: { onSelect: (authority: Authority) => void }) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const trimmed = query.trim();
    return trimmed.length > 0 ? searchAuthorities(trimmed, 8) : authorities;
  }, [query]);

  return (
    <section className="rounded-xl border border-dashed border-slate-300 bg-white p-5">
      <h3 className="font-semibold text-slate-950">{guidedCopy.authority.browseHeading}</h3>
      <p className="mt-2 text-sm text-slate-600">{guidedCopy.authority.browseBody}</p>

      <input
        type="text"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={guidedCopy.authority.searchPlaceholder}
        className="mt-4 w-full rounded-lg border border-slate-300 p-2 text-sm text-slate-900 outline-none ring-teal-600 focus:ring-2"
      />

      <div className="mt-3 grid gap-2">
        {results.length === 0 && <p className="text-sm text-slate-500">{guidedCopy.authority.searchEmpty}</p>}
        {results.map((authority) => (
          <button
            key={authority.id}
            type="button"
            onClick={() => onSelect(authority)}
            className="rounded-lg border border-slate-200 p-3 text-left text-sm hover:border-teal-300 hover:bg-teal-50"
          >
            <p className="font-semibold text-slate-950">{authority.name}</p>
            <p className="mt-1 text-slate-600">{authority.scope}</p>
          </button>
        ))}
      </div>
    </section>
  );
}