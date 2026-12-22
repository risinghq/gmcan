import type { AdminMember, AdminMemberListItem, AuthorCandidate, MemberPublishability } from "@gmcan/contracts/admin";
import { type Locale, translationsBy } from "@gmcan/contracts/locale";

import { db, readBatch } from "../../db/client.js";
import type { MemberTypeCode } from "../../db/schema.js";
import { assetUrl } from "../assets/urls.js";
import { listProjectsLocalized } from "../project/queries.js";
import { listPublications } from "../publication/queries.js";
import { memberFullName } from "./name.js";
import { withMemberPhoto } from "./photo.js";
import { memberPublishability, publicLocalizedMemberSelectQuery, publicMember } from "./read-model.js";

export async function listMembersLocalized(locale: Locale) {
  const rows = await publicLocalizedMemberSelectQuery(locale).execute();
  return rows.map((row) => publicMember(row));
}

export async function listAdminMembers(
  locale: Locale,
  filter?: {
    isActive?: number;
    memberTypeCode?: MemberTypeCode;
    q?: string;
  },
): Promise<AdminMemberListItem[]> {
  let query = db
    .selectFrom("member")
    .leftJoin("member_type", "member_type.code", "member.memberTypeCode")
    .leftJoin("member_type_translation", (join) =>
      join
        .onRef("member_type_translation.memberTypeCode", "=", "member_type.code")
        .on("member_type_translation.locale", "=", locale),
    )
    .innerJoin("member_translation", (join) =>
      join.onRef("member_translation.memberId", "=", "member.id").on("member_translation.locale", "=", locale),
    )
    .leftJoin("prefix", "prefix.code", "member.prefixCode")
    .select([
      "member.id",
      "member.dni",
      "member.email",
      "member.firstName",
      "member.lastName",
      "member.maternalName",
      "member.birthDate",
      "member_translation.bio as bio",
      "member.isActive",
      "member.roleCode",
      "member.memberTypeCode",
      "member.prefixCode",
      "member.photoAssetId",
      "member_type_translation.nameSingular as memberTypeName",
      "prefix.label as prefixName",
    ]);

  if (filter?.isActive !== undefined) query = query.where("member.isActive", "=", filter.isActive);
  if (filter?.memberTypeCode !== undefined) query = query.where("member.memberTypeCode", "=", filter.memberTypeCode);
  if (filter?.q) {
    const like = `%${filter.q}%`;
    query = query.where((eb) =>
      eb.or([
        eb("member.firstName", "like", like),
        eb("member.lastName", "like", like),
        eb("member.maternalName", "like", like),
        eb("member.email", "like", like),
      ]),
    );
  }

  const rows = await query.orderBy("member.lastName", "asc").execute();
  return rows.map((row) =>
    Object.assign(
      { photoUrl: assetUrl(row.photoAssetId) },
      {
        id: row.id,
        dni: row.dni,
        email: row.email,
        firstName: row.firstName,
        lastName: row.lastName,
        maternalName: row.maternalName,
        birthDate: row.birthDate,
        bio: row.bio,
        isActive: row.isActive,
        roleCode: row.roleCode,
        memberTypeCode: row.memberTypeCode,
        memberTypeName: row.memberTypeName ?? "",
        prefixCode: row.prefixCode,
        prefixName: row.prefixName,
        publishability: memberPublishability(row),
      },
    ),
  );
}

export async function getAccountMember(id: number) {
  return db
    .selectFrom("member")
    .select([
      "id",
      "email",
      "firstName",
      "lastName",
      "maternalName",
      "prefixCode",
      "roleCode",
      "isActive",
      "photoAssetId",
    ])
    .where("id", "=", id)
    .executeTakeFirst();
}

/** Sign-in and password reset use this read. It and `getPasswordHash` are the only reads that return `passwordHash`. */
export async function getMemberByEmail(email: string) {
  return db
    .selectFrom("member")
    .select(["id", "firstName", "isActive", "roleCode", "passwordHash"])
    .where("email", "=", email)
    .executeTakeFirst();
}

/** A signed-in member proves their current password with this read before they change it. */
export async function getPasswordHash(id: number) {
  const row = await db.selectFrom("member").select("passwordHash").where("id", "=", id).executeTakeFirst();
  return row?.passwordHash;
}

export async function getMemberProfileLocalized(slug: string, locale: Locale) {
  const row = await publicLocalizedMemberSelectQuery(locale).where("member.slug", "=", slug).executeTakeFirst();
  if (!row) return null;
  const member = publicMember(row);

  const [projects, publications] = await Promise.all([
    listProjectsLocalized(locale, undefined, member.id),
    listPublications(locale, { memberId: member.id }),
  ]);
  return { member, projects, publications };
}

export async function searchAuthorPool(q: string): Promise<AuthorCandidate[]> {
  const like = `%${q}%`;
  const [members, externals] = await Promise.all([
    db
      .selectFrom("member")
      .select(["id", "firstName", "lastName", "maternalName", "photoAssetId"])
      .where((eb) =>
        eb.or([eb("firstName", "like", like), eb("lastName", "like", like), eb("maternalName", "like", like)]),
      )
      .orderBy("firstName", "asc")
      .execute(),
    db
      .selectFrom("publication_author")
      .select("externalName")
      .where("memberId", "is", null)
      .where("externalName", "like", like)
      .distinct()
      .orderBy("externalName", "asc")
      .execute(),
  ]);

  const registered = members.map((m): AuthorCandidate => {
    const name = memberFullName(m);
    return Object.assign(
      { photoUrl: assetUrl(m.photoAssetId) },
      {
        kind: "registered" as const,
        memberId: m.id,
        name,
      },
    );
  });
  const external = externals.flatMap(({ externalName }): AuthorCandidate[] =>
    externalName === null ? [] : [{ kind: "external", name: externalName }],
  );
  return [...registered, ...external];
}

export async function memberExists(id: number) {
  return !!(await db.selectFrom("member").select("id").where("id", "=", id).executeTakeFirst());
}

export async function verifyEmailExists(email: string) {
  return db.selectFrom("member").select("id").where("email", "=", email).executeTakeFirst();
}

export async function getAdminMember(id: number): Promise<AdminMember | undefined> {
  const [members, translations] = await readBatch([
    db
      .selectFrom("member")
      .select([
        "id",
        "dni",
        "email",
        "firstName",
        "lastName",
        "maternalName",
        "birthDate",
        "isActive",
        "roleCode",
        "memberTypeCode",
        "prefixCode",
        "genderCode",
        "photoAssetId",
      ])
      .select((eb) =>
        eb
          .or([
            eb.exists(eb.selectFrom("news").select("news.id").whereRef("news.authorId", "=", "member.id")),
            eb.exists(
              eb
                .selectFrom("publication_author")
                .select("publication_author.publicationId")
                .whereRef("publication_author.memberId", "=", "member.id"),
            ),
            eb.exists(
              eb
                .selectFrom("project_member")
                .select("project_member.projectId")
                .whereRef("project_member.memberId", "=", "member.id"),
            ),
          ])
          .as("inUse"),
      )
      .where("id", "=", id),
    db.selectFrom("member_translation").select(["locale", "bio"]).where("memberId", "=", id),
  ]);
  const member = members[0];
  if (!member) return undefined;

  const bios = new Map(translations.map((tr) => [tr.locale, tr.bio]));
  return {
    ...withMemberPhoto(member),
    isActive: member.isActive === 1 ? 1 : 0,
    inUse: Boolean(member.inUse),
    translations: translationsBy((locale) => ({ bio: bios.get(locale) ?? "" })),
  };
}

export async function getMemberPublishability(id: number): Promise<MemberPublishability> {
  const member = await db
    .selectFrom("member")
    .select(["dni", "email", "firstName", "lastName", "isActive", "roleCode"])
    .where("id", "=", id)
    .executeTakeFirst();

  if (!member) return { publishable: false, missing: ["member"] };
  return memberPublishability(member);
}
