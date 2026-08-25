import { authorities } from "./authorities";
import type { Authority } from "@/lib/validation/schema";

/**
 * Plain substring/keyword search over the curated dataset — no AI call.
 * Used as retrieval before the AI ranking step in Guided, and directly
 * (no ranking) if/when an Express-style route is added later.
 */
export function searchAuthorities(query: string, limit = 5): Authority[] {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 2);

  if (terms.length === 0) return authorities.slice(0, limit);

  const scored = authorities.map((authority) => {
    const haystack = `${authority.name} ${authority.ministry} ${authority.department ?? ""} ${authority.scope}`.toLowerCase();
    const score = terms.reduce((acc, term) => acc + (haystack.includes(term) ? 1 : 0), 0);
    return { authority, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.authority);
}

export function getAuthorityById(id: string): Authority | undefined {
  return authorities.find((a) => a.id === id);
}
