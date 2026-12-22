/** The paths Angular renders, with everything below them. The Astro worker renders the rest, unknown paths included. */
const ANGULAR_AREA = /^(\/en)?\/(dashboard|login|error|reset-password)(\/|$)/;

export function isSitePage({ pathname }: URL): boolean {
  return !ANGULAR_AREA.test(pathname);
}

export function isSiteAsset({ pathname }: URL): boolean {
  return pathname.startsWith("/_astro/");
}
