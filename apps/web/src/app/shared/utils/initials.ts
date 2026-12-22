/** A leading abbreviation followed by two more words is an academic prefix, as in "Dr. Ana Torres". */
export function initials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const named = words.length > 2 && words[0]!.endsWith(".") ? words.slice(1) : words;
  return named
    .map((word) => word.match(/\p{L}/u)?.[0] ?? "")
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toLocaleUpperCase();
}
