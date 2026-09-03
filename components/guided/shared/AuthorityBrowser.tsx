"use client";

import { useMemo, useState } from "react";
import { authorities } from "@/lib/authorities/authorities";
import { searchAuthorities } from "@/lib/authorities/search";
import type { Authority } from "@/lib/validation/schema";

/**
 * Round 2: grouped by ministry (Authority already carries this field —
 * no schema change needed), and used unconditionally now — AuthorityStep
 * renders this next to the AI pick regardless of confidence, not just
 * on noConfidentMatch. Turns the manual browser from a fallback into a
 * standing "you can always override" affordance.
 */
export function AuthorityBrowser({
  onSelect,
  heading = "Or choose the office yourself",
  body = "Search or browse by ministry — this isn't an AI guess, it's your own pick from the same directory.",
}: {
  onSelect: (authority: Authority) => void;
  heading?: string;
  body?: string;
}) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const trimmed = query.trim();
    return trimmed.length > 0 ? searchAuthorities(trimmed, 20) : authorities;
  }, [query]);

  const grouped = useMemo(() => {
    const map = new Map<string, Authority[]>();
    for (const authority of results) {
      const list = map.get(authority.ministry) ?? [];
      list.push(authority);
      map.set(authority.ministry, list);
    }
    return Array.from(map.entries());
  }, [results]);

  return (
    <section className="rounded-xl border border-dashed border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5">
      <h3 className="font-semibold text-[color:var(--color-ink)]">{heading}</h3>
      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">{body}</p>

      <input
        type="text"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by ministry, department, or topic"
        className="mt-4 w-full rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-2 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
      />

      <div className="mt-3 space-y-4">
        {grouped.length === 0 && <p className="text-sm text-[color:var(--color-ink-faint)]">No offices match that search.</p>}
        {grouped.map(([ministry, list]) => (
          <div key={ministry}>
            <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--color-ink-faint)]">
              {ministry}
            </p>
            <div className="mt-1.5 grid gap-2">
              {list.map((authority) => (
                <button
                  key={authority.id}
                  type="button"
                  onClick={() => onSelect(authority)}
                  className="rounded-lg border border-[color:var(--color-border-warm)] p-3 text-left text-sm transition-colors hover:border-[color:var(--color-navy)] hover:bg-[color:var(--color-navy-soft)]"
                >
                  <p className="font-semibold text-[color:var(--color-ink)]">{authority.name}</p>
                  <p className="mt-1 text-[color:var(--color-ink-soft)]">{authority.scope}</p>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}