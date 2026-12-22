import { SLUG_PATTERN } from "@gmcan/contracts/formats";
import { PublicNewsApi } from "@gmcan/contracts/routes";
import type { AstroGlobal } from "astro";

import { find } from "./api";

/** The article the address names, or null when no published news has that slug. */
export async function findNews(page: AstroGlobal) {
  const { slug = "" } = page.params;
  return SLUG_PATTERN.test(slug) ? find(page, PublicNewsApi.endpoints.get, { params: { slug } }) : null;
}
