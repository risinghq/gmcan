import type { AdminMethod, AdminResearchLine } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";
import type { HomeLine, HomeMethod } from "@gmcan/contracts/public";
import type { Selectable } from "kysely";

import { db, queryInChunks } from "../../db/client.js";
import type { MethodTable, ResearchLineTable } from "../../db/schema.js";
import { parseTranslations, translated } from "../../lib/translations.js";
import { assetUrl } from "../assets/urls.js";

type ResearchLineRow = Selectable<ResearchLineTable>;
type MethodRow = Selectable<MethodTable>;

export function listResearchLines(): Promise<ResearchLineRow[]> {
  return db.selectFrom("research_line").selectAll().orderBy("id").execute();
}

export function getResearchLine(id: number): Promise<ResearchLineRow | undefined> {
  return db.selectFrom("research_line").selectAll().where("id", "=", id).executeTakeFirst();
}

export function listMethods(): Promise<MethodRow[]> {
  return db.selectFrom("method").selectAll().orderBy("id").execute();
}

export function getMethod(id: number): Promise<MethodRow | undefined> {
  return db.selectFrom("method").selectAll().where("id", "=", id).executeTakeFirst();
}

function withAsset<Row extends { photoAssetId: number | null }>({ photoAssetId, ...row }: Row) {
  return { ...row, asset: assetUrl(photoAssetId) };
}

export async function listHomeLines(locale: Locale): Promise<HomeLine[]> {
  const line = translated("research_line", locale);
  const rows = await db
    .selectFrom("research_line")
    .select(["id", "photoAssetId", "glyph"])
    .select([line("name").as("name"), line("description").as("description")])
    .orderBy("id")
    .execute();
  return rows.map(withAsset);
}

export async function listHomeMethods(locale: Locale): Promise<HomeMethod[]> {
  const method = translated("method", locale);
  const rows = await db
    .selectFrom("method")
    .select(["id", "photoAssetId", "glyph"])
    .select([method("name").as("name"), method("summary").as("summary")])
    .orderBy("id")
    .execute();
  return rows.map(withAsset);
}

export async function toAdminResearchLineViews(rows: ResearchLineRow[]): Promise<AdminResearchLine[]> {
  const ids = rows.map((row) => row.id);
  const [links, projects] = await Promise.all([
    queryInChunks(ids, (chunk) =>
      db
        .selectFrom("research_line_method")
        .select(["researchLineId", "methodId"])
        .where("researchLineId", "in", chunk)
        .orderBy("methodId")
        .execute(),
    ),
    queryInChunks(ids, (chunk) =>
      db.selectFrom("project").select("researchLineId").distinct().where("researchLineId", "in", chunk).execute(),
    ),
  ]);
  const used = new Set(projects.map((project) => project.researchLineId));
  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    asset: assetUrl(row.photoAssetId),
    glyph: row.glyph,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    methodIds: links.filter((link) => link.researchLineId === row.id).map((link) => link.methodId),
    inUse: used.has(row.id),
    translations: parseTranslations("research_line", row),
  }));
}

export async function toAdminMethodViews(rows: MethodRow[]): Promise<AdminMethod[]> {
  const links = await queryInChunks(
    rows.map((row) => row.id),
    (chunk) =>
      db
        .selectFrom("method_software")
        .select(["methodId", "softwareId"])
        .where("methodId", "in", chunk)
        .orderBy("softwareId")
        .execute(),
  );
  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    asset: assetUrl(row.photoAssetId),
    glyph: row.glyph,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    softwareIds: links.filter((link) => link.methodId === row.id).map((link) => link.softwareId),
    translations: parseTranslations("method", row),
  }));
}
