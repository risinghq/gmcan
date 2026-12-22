/** Paths the Astro worker answers; the rest of the site is still Angular's. */
const SITE_PAGES = new Set(["/publications", "/en/publications"]);

export function isSitePage({ pathname }: URL): boolean {
  return SITE_PAGES.has(pathname);
}

export function isSiteAsset({ pathname }: URL): boolean {
  return pathname.startsWith("/_astro/");
}
