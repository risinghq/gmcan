/** Public pages the Astro worker renders, by path without the language prefix. Angular renders the rest. */
export const SITE_PATHS = [
  "about",
  "about/facilities",
  "about/future-work",
  "about/methods",
  "about/research-lines",
  "projects",
  "publications",
];

const SITE_PAGES = new Set(SITE_PATHS.flatMap((path) => [`/${path}`, `/en/${path}`]));

export function isSitePage({ pathname }: URL): boolean {
  return SITE_PAGES.has(pathname);
}

export function isSiteAsset({ pathname }: URL): boolean {
  return pathname.startsWith("/_astro/");
}
