import type { Account } from "@gmcan/contracts/admin";

import { roleByCode } from "../authz/permissions.js";
import type { Locale } from "../lib/public-locale.js";
import { capabilitiesForActor } from "../middleware/authz.js";
import { memberFullName, resolveMemberPhotoView } from "./member-photo.service.js";
import { getAccountMember } from "./member.service.js";

export async function getAccountView(memberId: number, locale: Locale): Promise<Account | undefined> {
  const member = await getAccountMember(memberId);
  if (!member) return undefined;
  const { roleCode, isActive, ...account } = member;

  const role = roleByCode[roleCode];
  const capabilities = role ? capabilitiesForActor({ id: member.id, roleCode, role, isActive }) : [];
  const photo = await resolveMemberPhotoView({ memberId, fullName: memberFullName(member), locale });
  return { ...account, ...photo, capabilities };
}
