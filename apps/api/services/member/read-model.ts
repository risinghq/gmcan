import type { MemberPublishability } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";

import { db } from "../../db/client.js";
import type { RoleCode } from "../../db/schema.js";
import { withMemberPhoto } from "./photo.js";

interface PublishFields {
  dni: string;
  email: string;
  firstName: string;
  lastName: string;
  roleCode: RoleCode;
}

/** The public site lists current and former members; the administrator account is never one of them. */
export function memberPublishability(member: PublishFields): MemberPublishability {
  const missing: string[] = [];
  if (!member.dni) missing.push("dni");
  if (!member.email) missing.push("email");
  if (!member.firstName) missing.push("firstName");
  if (!member.lastName) missing.push("lastName");
  if (member.roleCode === "administrator") missing.push("roleCode");
  return { publishable: missing.length === 0, missing };
}

export function publicMember<Row extends { isActive: number; photoAssetId: number | null }>({ isActive, ...row }: Row) {
  return { ...withMemberPhoto(row), former: isActive !== 1 };
}

export function publicLocalizedMemberSelectQuery(locale: Locale) {
  return db
    .selectFrom("member")
    .innerJoin("member_translation", (join) =>
      join.onRef("member_translation.memberId", "=", "member.id").on("member_translation.locale", "=", locale),
    )
    .select([
      "member.id as id",
      "member.slug as slug",
      "member.firstName as firstName",
      "member.lastName as lastName",
      "member.maternalName as maternalName",
      "member_translation.bio as bio",
      "member.roleCode as roleCode",
      "member.memberTypeCode as memberTypeCode",
      "member.prefixCode as prefixCode",
      "member.photoAssetId as photoAssetId",
      "member.isActive as isActive",
    ])
    .where("member.roleCode", "!=", "administrator");
}
