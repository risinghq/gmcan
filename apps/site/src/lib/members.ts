import { SLUG_PATTERN } from "@gmcan/contracts/formats";
import { PublicMembersApi } from "@gmcan/contracts/routes";
import type { AstroGlobal } from "astro";

import { find } from "./api";

/** The profile of the member the address names, or null when nobody has that slug. */
export async function findMember(page: AstroGlobal) {
  const { slug = "" } = page.params;
  return SLUG_PATTERN.test(slug) ? find(page, PublicMembersApi.endpoints.get, { params: { slug } }) : null;
}
