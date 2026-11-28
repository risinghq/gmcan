const MAX_LENGTH = 80;

/** Cuts at the last whole word within the limit, or mid-word when the first word alone is longer. */
function truncate(slug: string): string {
  if (slug.length <= MAX_LENGTH) return slug;
  const cut = slug.lastIndexOf("-", MAX_LENGTH);
  return cut > 0 ? slug.slice(0, cut) : slug.slice(0, MAX_LENGTH);
}

export function slugify(text: string): string {
  const slug = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return truncate(slug) || "item";
}

/** The base slug, or the base with the first free numeric suffix from 2 up. */
export function freeSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

/** One slug per text, in order, each distinct from the ones before it. */
export function distinctSlugs(texts: readonly string[]): string[] {
  const taken = new Set<string>();
  return texts.map((text) => {
    const slug = freeSlug(slugify(text), taken);
    taken.add(slug);
    return slug;
  });
}
