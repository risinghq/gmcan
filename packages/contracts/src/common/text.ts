/**
 * Lowercases text, drops its combining marks and turns every dash into a hyphen, so "Éxito" matches
 * "exito" and "Cu–Ag" matches "cu-ag".
 */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[\p{Pd}\u2212]/gu, "-")
    .toLowerCase();
}

/** Whether every word of the query appears in the texts, ignoring case, accents and the kind of dash. */
export function matchesQuery(query: string, texts: readonly (string | null | undefined)[]): boolean {
  const haystack = fold(texts.filter(Boolean).join("\n"));
  return fold(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}
