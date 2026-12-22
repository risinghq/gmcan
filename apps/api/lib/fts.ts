/**
 * Builds an FTS5 MATCH expression that finds every word of the input as a prefix in `columns`.
 * Extracts words using Unicode character classes and quotes them to treat FTS5 operators as plain
 * text. Returns null if the input has no words.
 */
export function ftsPrefixQuery(input: string, columns: readonly string[]): string | null {
  const words = input.match(/[\p{L}\p{N}\p{M}]+/gu);
  if (!words) return null;
  const filter = `{${columns.join(" ")}}`;
  return words.map((word) => `${filter} : "${word}"*`).join(" AND ");
}
