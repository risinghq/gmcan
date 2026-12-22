import type { LookupData, PublicMember } from "@gmcan/contracts/public";

export type MemberGroup = { code: string; name: string; members: PublicMember[] };

/** One group per category of current members, then the former members of every category by surname. */
export function groupMembers(
  members: readonly PublicMember[],
  types: LookupData["memberTypes"],
  formerName: string,
): MemberGroup[] {
  const current = members.filter((member) => !member.former);
  const former = members
    .filter((member) => member.former)
    .toSorted((a, b) => a.lastName.localeCompare(b.lastName, "es"));
  return [
    ...types.map((type) => ({
      code: type.code,
      name: type.name,
      members: current.filter((member) => member.memberTypeCode === type.code),
    })),
    { code: "former", name: formerName, members: former },
  ].filter((group) => group.members.length > 0);
}
