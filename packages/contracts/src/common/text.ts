/** Lowercases text and drops its combining marks, so "Éxito" matches "exito". */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Whether every word of the query appears in the texts, ignoring case and accents. */
export function matchesQuery(query: string, texts: readonly (string | null | undefined)[]): boolean {
  const haystack = fold(texts.filter(Boolean).join("\n"));
  return fold(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}
