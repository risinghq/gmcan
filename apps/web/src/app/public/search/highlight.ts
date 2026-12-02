export interface TextPart {
  text: string;
  match: boolean;
}

function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Splits text around every match of the query, ignoring case and accents. */
export function highlight(text: string, query: string): TextPart[] {
  const needle = fold(query.trim());
  if (!needle) return [{ text, match: false }];

  const chars = Array.from(text);
  const owners: number[] = [];
  let folded = "";
  chars.forEach((char, index) => {
    const part = fold(char);
    folded += part;
    owners.push(...Array.from({ length: part.length }, () => index));
  });

  const parts: TextPart[] = [];
  const slice = (start: number, end?: number) => chars.slice(start, end).join("");
  let cursor = 0;
  for (let at = folded.indexOf(needle); at !== -1; at = folded.indexOf(needle, at + needle.length)) {
    const start = owners[at]!;
    const end = owners[at + needle.length - 1]! + 1;
    if (start > cursor) parts.push({ text: slice(cursor, start), match: false });
    parts.push({ text: slice(start, end), match: true });
    cursor = end;
  }

  if (cursor < chars.length) parts.push({ text: slice(cursor), match: false });
  return parts;
}
