import { personName } from "@app/shared/utils/person-name";
import type { LookupData, PublicMember } from "@gmcan/contracts/public";

/** A member's name with their title. A bachelor's degree is not written before a name. */
export function memberName(member: PublicMember, lookup: LookupData): string {
  const title =
    member.prefixCode === "bach" ? undefined : lookup.prefixes.find(({ code }) => code === member.prefixCode)?.label;
  return [title, personName(member)].filter(Boolean).join(" ");
}
