import type { AboutTranslation, AdminAbout, AdminGroup } from "@gmcan/contracts/admin";
import { AboutSectionSchema, type PublicGroupTopic } from "@gmcan/contracts/public";
import type { z } from "zod";

import { db, queryInChunks } from "../../db/client.js";
import type { MethodRow, ResearchLineRow } from "../../db/schema.js";
import { AppError } from "../../lib/errors/app-error.js";
import type { Locale } from "../../lib/public-locale.js";
import { assetUrl } from "../assets/urls.js";

/** Stored JSON that is absent or malformed is a data fault, not a client error. */
function parseStoredJson<T>(raw: string, schema: z.ZodType<T>, field: string): T {
  try {
    return schema.parse(JSON.parse(raw));
  } catch {
    throw new AppError("internal_error", "Malformed stored content", 500, { field });
  }
}

type GroupAssetIds = { facilitiesAssetId: number | null; headerAssetId: number | null; footerAssetId: number | null };

function groupAssets(row: GroupAssetIds): AdminGroup["assets"] {
  return {
    facilities: assetUrl(row.facilitiesAssetId),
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
            futureWork: tr.futureWork,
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
      "research_group_translation.futureWork as futureWork",
      "research_group_translation.publicationsSection as publicationsSection",
      "research_group_translation.projectsSection as projectsSection",
      "research_group.facilitiesAssetId as facilitiesAssetId",
      "research_group.headerAssetId as headerAssetId",
      "research_group.footerAssetId as footerAssetId",
    ])
    .where("research_group_translation.locale", "=", locale)
    .execute();
  return rows.map((row) => Object.assign(row, { assets: groupAssets(row) }));
}

interface StoredAboutTranslation {
  description: string;
  objectivesContent: string;
  servicesContent: string;
}

function parseAboutTranslation(tr: StoredAboutTranslation, label: string): AboutTranslation {
  return {
    description: tr.description,
    objectivesContent: parseStoredJson(tr.objectivesContent, AboutSectionSchema, `${label}:objectivesContent`),
    servicesContent: parseStoredJson(tr.servicesContent, AboutSectionSchema, `${label}:servicesContent`),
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
      "about_translation.description as description",
      "about_translation.objectivesContent as objectivesContent",
      "about_translation.servicesContent as servicesContent",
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

export async function listResearchLines(groupId?: number) {
  let query = db.selectFrom("research_line").selectAll();
  if (groupId !== undefined) query = query.where("groupId", "=", groupId);
  return query.execute();
}

export async function listResearchLinesLocalized(locale: Locale, groupId?: number) {
  let query = db
    .selectFrom("research_line")
    .innerJoin("research_line_translation", "research_line_translation.researchLineId", "research_line.id")
    .select([
      "research_line.id as id",
      "research_line.groupId as groupId",
      "research_line.createdAt as createdAt",
      "research_line.updatedAt as updatedAt",
      "research_line.photoAssetId as photoAssetId",
      "research_line_translation.name as name",
      "research_line_translation.description as description",
    ])
    .where("research_line_translation.locale", "=", locale);
  if (groupId !== undefined) query = query.where("research_line.groupId", "=", groupId);
  return query.execute();
}

function topic({ photoAssetId, ...row }: Omit<PublicGroupTopic, "asset"> & { photoAssetId: number | null }) {
  return { ...row, asset: assetUrl(photoAssetId) } satisfies PublicGroupTopic;
}

export async function listPublicResearchLines(locale: Locale): Promise<PublicGroupTopic[]> {
  return (await listResearchLinesLocalized(locale)).map(topic);
}

export async function listPublicMethods(locale: Locale): Promise<PublicGroupTopic[]> {
  return (await listMethodsLocalized(locale)).map(topic);
}

export async function getResearchLine(id: number) {
  return db.selectFrom("research_line").selectAll().where("id", "=", id).executeTakeFirst();
}

export async function getResearchLineLocalized(id: number, locale: Locale) {
  const row = await db
    .selectFrom("research_line")
    .innerJoin("research_line_translation", "research_line_translation.researchLineId", "research_line.id")
    .select([
      "research_line.id as id",
      "research_line.groupId as groupId",
      "research_line.createdAt as createdAt",
      "research_line.updatedAt as updatedAt",
      "research_line.photoAssetId as photoAssetId",
      "research_line_translation.name as name",
      "research_line_translation.description as description",
    ])
    .where("research_line.id", "=", id)
    .where("research_line_translation.locale", "=", locale)
    .executeTakeFirst();
  return row && topic(row);
}

export async function toAdminResearchLineViews(rows: ResearchLineRow[]) {
  const translations = await queryInChunks(
    rows.map((row) => row.id),
    (chunk) =>
      db
        .selectFrom("research_line_translation")
        .select(["researchLineId", "locale", "name", "description"])
        .where("researchLineId", "in", chunk)
        .execute(),
  );
  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    asset: assetUrl(row.photoAssetId),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    translations: Object.fromEntries(
      translations
        .filter((tr) => tr.researchLineId === row.id)
        .map((tr) => [tr.locale, { name: tr.name, description: tr.description }]),
    ),
  }));
}

export async function listMethods(groupId?: number) {
  let query = db.selectFrom("method").selectAll();
  if (groupId !== undefined) query = query.where("groupId", "=", groupId);
  return query.execute();
}

export async function listMethodsLocalized(locale: Locale, groupId?: number) {
  let query = db
    .selectFrom("method")
    .innerJoin("method_translation", "method_translation.methodId", "method.id")
    .select([
      "method.id as id",
      "method.groupId as groupId",
      "method.createdAt as createdAt",
      "method.updatedAt as updatedAt",
      "method.photoAssetId as photoAssetId",
      "method_translation.name as name",
      "method_translation.description as description",
    ])
    .where("method_translation.locale", "=", locale);
  if (groupId !== undefined) query = query.where("method.groupId", "=", groupId);
  return query.execute();
}

export async function getMethod(id: number) {
  return db.selectFrom("method").selectAll().where("id", "=", id).executeTakeFirst();
}

export async function getMethodLocalized(id: number, locale: Locale) {
  const row = await db
    .selectFrom("method")
    .innerJoin("method_translation", "method_translation.methodId", "method.id")
    .select([
      "method.id as id",
      "method.groupId as groupId",
      "method.createdAt as createdAt",
      "method.updatedAt as updatedAt",
      "method.photoAssetId as photoAssetId",
      "method_translation.name as name",
      "method_translation.description as description",
    ])
    .where("method.id", "=", id)
    .where("method_translation.locale", "=", locale)
    .executeTakeFirst();
  return row && topic(row);
}

export async function toAdminMethodViews(rows: MethodRow[]) {
  const translations = await queryInChunks(
    rows.map((row) => row.id),
    (chunk) =>
      db
        .selectFrom("method_translation")
        .select(["methodId", "locale", "name", "description"])
        .where("methodId", "in", chunk)
        .execute(),
  );
  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    asset: assetUrl(row.photoAssetId),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    translations: Object.fromEntries(
      translations
        .filter((tr) => tr.methodId === row.id)
        .map((tr) => [tr.locale, { name: tr.name, description: tr.description }]),
    ),
  }));
}

export async function listSoftware(groupId?: number) {
  let query = db.selectFrom("software").selectAll();
  if (groupId !== undefined) query = query.where("groupId", "=", groupId);
  return query.execute();
}

export async function listSoftwareLocalized(locale: Locale, groupId?: number) {
  let query = db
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
    .where("software_translation.locale", "=", locale);
  if (groupId !== undefined) query = query.where("software.groupId", "=", groupId);
  return query.execute();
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
