"use client";

import { useMemo, useState } from "react";
import { authorities } from "@/lib/authorities/authorities";
import { searchAuthorities } from "@/lib/authorities/search";
import { guidedCopy } from "@/lib/content/guided-copy";
import type { Authority } from "@/lib/validation/schema";

export function AuthorityBrowser({ onSelect }: { onSelect: (authority: Authority) => void }) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const trimmed = query.trim();
    return trimmed.length > 0 ? searchAuthorities(trimmed, 8) : authorities;
  }, [query]);

  return (
    <section className="rounded-xl border border-dashed border-[color:var(--color-border-warm)] bg-[color:var(--color-paper-raised)] p-5">
      <h3 className="font-semibold text-[color:var(--color-ink)]">{guidedCopy.authority.browseHeading}</h3>
      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">{guidedCopy.authority.browseBody}</p>

      <input
        type="text"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={guidedCopy.authority.searchPlaceholder}
        className="mt-4 w-full rounded-lg border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-2 text-sm text-[color:var(--color-ink)] outline-none focus-visible:border-[color:var(--color-navy)]"
      />

      <div className="mt-3 grid gap-2">
        {results.length === 0 && <p className="text-sm text-[color:var(--color-ink-faint)]">{guidedCopy.authority.searchEmpty}</p>}
        {results.map((authority) => (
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
    </section>
  );
}