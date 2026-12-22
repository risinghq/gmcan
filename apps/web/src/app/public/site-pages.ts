/**
 * Public pages the Astro worker renders, as router paths without the language prefix. Angular renders the rest.
 * `:slug` is the only parameter `isSitePage` knows.
 */
export const SITE_PATHS = [
  "about",
  "about/facilities",
  "about/future-work",
  "about/methods",
  "about/research-lines",
  "join-us",
  "members",
  "members/:slug",
  "news",
  "news/:slug",
  "projects",
  "publications",
  "search",
];

const SITE_PAGE = new RegExp(`^(/en)?/(${SITE_PATHS.join("|").replaceAll(":slug", "[^/]+")})$`);

export function isSitePage({ pathname }: URL): boolean {
  return SITE_PAGE.test(pathname);
}

export function isSiteAsset({ pathname }: URL): boolean {
  return pathname.startsWith("/_astro/");
}
