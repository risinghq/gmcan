import { personName } from "@app/shared/utils/person-name";
import { SLUG_PATTERN } from "@gmcan/contracts/formats";
import type { LookupData, PublicMember } from "@gmcan/contracts/public";
import { PublicMembersApi } from "@gmcan/contracts/routes";
import type { AstroGlobal } from "astro";

import { find } from "./api";

/** A member's name with their title. A bachelor's degree is not written before a name. */
export function memberName(member: PublicMember, lookup: LookupData): string {
  const title =
    member.prefixCode === "bach" ? undefined : lookup.prefixes.find(({ code }) => code === member.prefixCode)?.label;
  return [title, personName(member)].filter(Boolean).join(" ");
}

/** The profile of the member the address names, or null when nobody has that slug. */
export async function findMember(page: AstroGlobal) {
  const { slug = "" } = page.params;
  return SLUG_PATTERN.test(slug) ? find(page, PublicMembersApi.endpoints.get, { params: { slug } }) : null;
}
