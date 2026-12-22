/**
 * Builds an FTS5 MATCH expression that finds every word of the input as a prefix in `columns`.
 * Extracts words using Unicode character classes and quotes them to treat FTS5 operators as plain
 * text. `alternatives` gives other expressions that also satisfy a word. Returns null if the input
 * has no words.
 */
export function ftsPrefixQuery(
  input: string,
  columns: readonly string[],
  alternatives: (word: string) => string[] = () => [],
): string | null {
  const words = input.match(/[\p{L}\p{N}\p{M}]+/gu);
  if (!words) return null;
  const filter = `{${columns.join(" ")}}`;
  // FTS5 takes no implicit AND between parenthesised expressions.
  return words.map((word) => `(${[`${filter} : "${word}"*`, ...alternatives(word)].join(" OR ")})`).join(" AND ");
}
