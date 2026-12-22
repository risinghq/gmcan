import type { AdminAbout, AdminGroup } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";
import type { PublicSoftware } from "@gmcan/contracts/public";

import { db, readBatch } from "../../db/client.js";
import { parseTranslations, translated } from "../../lib/translations.js";
import { assetUrl } from "../assets/urls.js";

type GroupAssetIds = { headerAssetId: number | null; footerAssetId: number | null };

function groupAssets(row: GroupAssetIds): AdminGroup["assets"] {
  return {
    header: assetUrl(row.headerAssetId),
    footer: assetUrl(row.footerAssetId),
  };
}

export async function listAdminGroups(): Promise<AdminGroup[]> {
  const rows = await db.selectFrom("research_group").selectAll().execute();
  return rows.map((row) => ({
    id: row.id,
    shortName: row.shortName,
    fullName: row.fullName,
    email: row.email,
    phone: row.phone,
    assets: groupAssets(row),
    translations: parseTranslations("research_group", row),
  }));
}

export async function listGroupsLocalized(locale: Locale) {
  const text = translated("research_group", locale);
  const rows = await db
    .selectFrom("research_group")
    .select([
      "id",
      "address",
      "email",
      "phone",
      "shortName as name",
      "fullName",
      "createdAt",
      "updatedAt",
      text("summary").as("summary"),
      text("facilities").as("facilities"),
      text("publicationsSection").as("publicationsSection"),
      text("projectsSection").as("projectsSection"),
      "headerAssetId",
      "footerAssetId",
    ])
    .execute();
  return rows.map((row) => Object.assign(row, { assets: groupAssets(row) }));
}

export async function listAboutLocalized(groupId: number, locale: Locale) {
  const rows = await db.selectFrom("about").selectAll().where("groupId", "=", groupId).execute();
  return rows.map((row) => {
    const { id, createdAt, updatedAt } = row;
    const asset = assetUrl(row.photoAssetId);
    return Object.assign({ id, groupId, asset, createdAt, updatedAt }, parseTranslations("about", row)[locale]);
  });
}

export async function listAdminAbout(groupId: number): Promise<AdminAbout[]> {
  const rows = await db.selectFrom("about").selectAll().where("groupId", "=", groupId).execute();
  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    asset: assetUrl(row.photoAssetId),
    translations: parseTranslations("about", row),
  }));
}

export async function listSoftware(groupId?: number) {
  let query = db.selectFrom("software").selectAll();
  if (groupId !== undefined) query = query.where("groupId", "=", groupId);
  return query.execute();
}

export async function listSoftwareLocalized(locale: Locale, groupId?: number): Promise<PublicSoftware[]> {
  const text = translated("software", locale);
  let software = db
    .selectFrom("software")
    .select(["id", "moreInfo", "groupId", "createdAt", "updatedAt"])
    .select([text("name").as("name"), text("description").as("description")])
    .orderBy("id");
  if (groupId !== undefined) software = software.where("groupId", "=", groupId);
  const [rows, methods] = await readBatch([
    software,
    db
      .selectFrom("method_software")
      .innerJoin("method", "method.id", "method_software.methodId")
      .select(["method_software.softwareId", "method.id", translated("method", locale)("name").as("name")])
      .orderBy("method.id"),
  ]);
  return rows.map((row) =>
    Object.assign({}, row, {
      methods: methods.filter((method) => method.softwareId === row.id).map(({ id, name }) => ({ id, name })),
    }),
  );
}

export async function getSoftware(id: number) {
  return db.selectFrom("software").selectAll().where("id", "=", id).executeTakeFirst();
}

export function toAdminSoftwareViews(rows: Awaited<ReturnType<typeof listSoftware>>) {
  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    moreInfo: row.moreInfo,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    translations: parseTranslations("software", row),
  }));
}

export async function getEquipment(id: number) {
  return db.selectFrom("equipment").selectAll().where("id", "=", id).executeTakeFirst();
}

export async function listEquipment(groupId?: number) {
  let query = db.selectFrom("equipment").selectAll();
  if (groupId !== undefined) query = query.where("groupId", "=", groupId);
  return query.execute();
}
