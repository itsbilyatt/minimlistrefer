export interface FuzzyMatch {
  /** Indexes of the matched characters in the text. Empty for an empty query. */
  indices: number[];
  /** Lower is better. */
  score: number;
}

/** Substring matches win; otherwise every query character must appear in order. Returns null when nothing matches. */
export function fuzzyMatch(query: string, text: string): FuzzyMatch | null {
  const needle = query.trim().toLowerCase();
  if (!needle) return { indices: [], score: 0 };
  const haystack = text.toLowerCase();

  const at = haystack.indexOf(needle);
  if (at >= 0) {
    return { indices: Array.from({ length: needle.length }, (_, i) => at + i), score: at };
  }

  const indices: number[] = [];
  let from = 0;
  for (const char of needle) {
    if (char === " ") continue;
    const found = haystack.indexOf(char, from);
    if (found < 0) return null;
    indices.push(found);
    from = found + 1;
  }
  const span = (indices[indices.length - 1] ?? 0) - (indices[0] ?? 0);
  return { indices, score: 100 + span };
}
