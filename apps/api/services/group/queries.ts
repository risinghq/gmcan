import type { AboutTranslation, AdminAbout, AdminGroup } from "@gmcan/contracts/admin";
import { AboutContentSchema, type PublicSoftware } from "@gmcan/contracts/public";

import { db, queryInChunks, readBatch } from "../../db/client.js";
import type { AboutTranslationTable } from "../../db/schema.js";
import type { Locale } from "../../lib/public-locale.js";
import { parseStoredJson } from "../../lib/stored-json.js";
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
  const translations = await queryInChunks(
    rows.map((row) => row.id),
    (chunk) => db.selectFrom("research_group_translation").selectAll().where("groupId", "in", chunk).execute(),
  );
  return rows.map((row) => ({
    id: row.id,
    shortName: row.shortName,
    fullName: row.fullName,
    email: row.email,
    phone: row.phone,
    assets: groupAssets(row),
    translations: Object.fromEntries(
      translations
        .filter((tr) => tr.groupId === row.id)
        .map((tr) => [
          tr.locale,
          {
            summary: tr.summary,
            facilities: tr.facilities,
            publicationsSection: tr.publicationsSection,
            projectsSection: tr.projectsSection,
          },
        ]),
    ),
  }));
}

export async function listGroupsLocalized(locale: Locale) {
  const rows = await db
    .selectFrom("research_group")
    .innerJoin("research_group_translation", "research_group_translation.groupId", "research_group.id")
    .select([
      "research_group.id as id",
      "research_group.address as address",
      "research_group.email as email",
      "research_group.phone as phone",
      "research_group.shortName as name",
      "research_group.fullName as fullName",
      "research_group.createdAt as createdAt",
      "research_group.updatedAt as updatedAt",
      "research_group_translation.summary as summary",
      "research_group_translation.facilities as facilities",
      "research_group_translation.publicationsSection as publicationsSection",
      "research_group_translation.projectsSection as projectsSection",
      "research_group.headerAssetId as headerAssetId",
      "research_group.footerAssetId as footerAssetId",
    ])
    .where("research_group_translation.locale", "=", locale)
    .execute();
  return rows.map((row) => Object.assign(row, { assets: groupAssets(row) }));
}

type StoredAboutTranslation = Omit<AboutTranslationTable, "aboutId" | "locale">;

function parseAboutTranslation(tr: StoredAboutTranslation, label: string): AboutTranslation {
  return {
    lead: tr.lead,
    description: tr.description,
    photoCaption: tr.photoCaption,
    objectives: parseStoredJson(tr.objectives, AboutContentSchema.shape.objectives, `${label}:objectives`),
    servicesLead: tr.servicesLead,
    services: parseStoredJson(tr.services, AboutContentSchema.shape.services, `${label}:services`),
  };
}

export async function listAboutLocalized(groupId: number, locale: Locale) {
  const rows = await db
    .selectFrom("about")
    .innerJoin("about_translation", "about_translation.aboutId", "about.id")
    .select([
      "about.id as id",
      "about.createdAt as createdAt",
      "about.updatedAt as updatedAt",
      "about.groupId as groupId",
      "about.photoAssetId as photoAssetId",
      "about_translation.lead as lead",
      "about_translation.description as description",
      "about_translation.photoCaption as photoCaption",
      "about_translation.objectives as objectives",
      "about_translation.servicesLead as servicesLead",
      "about_translation.services as services",
    ])
    .where("about.groupId", "=", groupId)
    .where("about_translation.locale", "=", locale)
    .execute();
  return rows.map((row) =>
    Object.assign(
      {
        id: row.id,
        groupId: row.groupId,
        asset: assetUrl(row.photoAssetId),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      },
      parseAboutTranslation(row, `about:${row.id}:${locale}`),
    ),
  );
}

export async function listAdminAbout(groupId: number): Promise<AdminAbout[]> {
  const rows = await db.selectFrom("about").selectAll().where("groupId", "=", groupId).execute();
  const ids = rows.map((row) => row.id);
  const translations = await queryInChunks(ids, (chunk) =>
    db.selectFrom("about_translation").selectAll().where("aboutId", "in", chunk).execute(),
  );
  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    asset: assetUrl(row.photoAssetId),
    translations: Object.fromEntries(
      translations
        .filter((tr) => tr.aboutId === row.id)
        .map((tr) => [tr.locale, parseAboutTranslation(tr, `about:${row.id}:${tr.locale}`)]),
    ),
  }));
}

export async function listSoftware(groupId?: number) {
  let query = db.selectFrom("software").selectAll();
  if (groupId !== undefined) query = query.where("groupId", "=", groupId);
  return query.execute();
}

export async function listSoftwareLocalized(locale: Locale, groupId?: number): Promise<PublicSoftware[]> {
  let software = db
    .selectFrom("software")
    .innerJoin("software_translation", "software_translation.softwareId", "software.id")
    .select([
      "software.id as id",
      "software.moreInfo as moreInfo",
      "software.groupId as groupId",
      "software.createdAt as createdAt",
      "software.updatedAt as updatedAt",
      "software_translation.name as name",
      "software_translation.description as description",
    ])
    .where("software_translation.locale", "=", locale)
    .orderBy("software.id");
  if (groupId !== undefined) software = software.where("software.groupId", "=", groupId);
  const [rows, methods] = await readBatch([
    software,
    db
      .selectFrom("method_software")
      .innerJoin("method_translation", "method_translation.methodId", "method_software.methodId")
      .select([
        "method_software.softwareId as softwareId",
        "method_software.methodId as id",
        "method_translation.name as name",
      ])
      .where("method_translation.locale", "=", locale)
      .orderBy("method_software.methodId"),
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

export async function toAdminSoftwareViews(rows: Awaited<ReturnType<typeof listSoftware>>) {
  const translations = await queryInChunks(
    rows.map((row) => row.id),
    (chunk) =>
      db
        .selectFrom("software_translation")
        .select(["softwareId", "locale", "name", "description"])
        .where("softwareId", "in", chunk)
        .execute(),
  );
  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    moreInfo: row.moreInfo,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    translations: Object.fromEntries(
      translations
        .filter((tr) => tr.softwareId === row.id)
        .map((tr) => [tr.locale, { name: tr.name, description: tr.description }]),
    ),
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
