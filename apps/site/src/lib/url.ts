import { englishAppPath } from "@app/shared/site-language";

/** The page's Spanish path, which names it in both languages. */
export function pagePath(url: URL): string {
  return englishAppPath(url.pathname) ?? url.pathname;
}

/** The current URL with some query params replaced; null drops one. */
export function withParams(url: URL, changes: Record<string, string | number | null>): string {
  const params = new URLSearchParams(url.search);
  for (const [name, value] of Object.entries(changes)) {
    if (value === null) params.delete(name);
    else params.set(name, String(value));
  }
  const query = params.toString();
  return query ? `${url.pathname}?${query}` : url.pathname;
}
