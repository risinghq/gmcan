import type { AdminMethod, AdminResearchLine } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";
import type { PublicGroupTopic } from "@gmcan/contracts/public";
import type { Selectable } from "kysely";

import { db, queryInChunks } from "../../db/client.js";
import type { MethodTable, ResearchLineTable } from "../../db/schema.js";
import { byLocale } from "../../lib/translations.js";
import { assetUrl } from "../assets/urls.js";
import { parseThesisTopics } from "./thesis-topics.js";

type ResearchLineRow = Selectable<ResearchLineTable>;
type MethodRow = Selectable<MethodTable>;

function topic({ photoAssetId, ...row }: Omit<PublicGroupTopic, "asset"> & { photoAssetId: number | null }) {
  return { ...row, asset: assetUrl(photoAssetId) } satisfies PublicGroupTopic;
}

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

export async function listResearchLineTopics(locale: Locale): Promise<PublicGroupTopic[]> {
  const rows = await db
    .selectFrom("research_line")
    .innerJoin("research_line_translation", "research_line_translation.researchLineId", "research_line.id")
    .select([
      "research_line.id as id",
      "research_line.groupId as groupId",
      "research_line.createdAt as createdAt",
      "research_line.updatedAt as updatedAt",
      "research_line.photoAssetId as photoAssetId",
      "research_line.glyph as glyph",
      "research_line_translation.name as name",
      "research_line_translation.description as description",
    ])
    .where("research_line_translation.locale", "=", locale)
    .orderBy("research_line.id")
    .execute();
  return rows.map(topic);
}

export async function listMethodTopics(locale: Locale): Promise<PublicGroupTopic[]> {
  const rows = await db
    .selectFrom("method")
    .innerJoin("method_translation", "method_translation.methodId", "method.id")
    .select([
      "method.id as id",
      "method.groupId as groupId",
      "method.createdAt as createdAt",
      "method.updatedAt as updatedAt",
      "method.photoAssetId as photoAssetId",
      "method.glyph as glyph",
      "method_translation.name as name",
      "method_translation.description as description",
    ])
    .where("method_translation.locale", "=", locale)
    .orderBy("method.id")
    .execute();
  return rows.map(topic);
}

export async function toAdminResearchLineViews(rows: ResearchLineRow[]): Promise<AdminResearchLine[]> {
  const ids = rows.map((row) => row.id);
  const [translations, links] = await Promise.all([
    queryInChunks(ids, (chunk) =>
      db
        .selectFrom("research_line_translation")
        .select(["researchLineId", "locale", "name", "description", "systems", "thesisTopics"])
        .where("researchLineId", "in", chunk)
        .execute(),
    ),
    queryInChunks(ids, (chunk) =>
      db
        .selectFrom("research_line_method")
        .select(["researchLineId", "methodId"])
        .where("researchLineId", "in", chunk)
        .orderBy("methodId")
        .execute(),
    ),
  ]);
  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    asset: assetUrl(row.photoAssetId),
    glyph: row.glyph,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    methodIds: links.filter((link) => link.researchLineId === row.id).map((link) => link.methodId),
    translations: byLocale(
      translations.filter((tr) => tr.researchLineId === row.id),
      (tr) => ({
        name: tr.name,
        description: tr.description,
        systems: tr.systems,
        thesisTopics: parseThesisTopics(tr.thesisTopics, `research_line:${row.id}:${tr.locale}`),
      }),
    ),
  }));
}

export async function toAdminMethodViews(rows: MethodRow[]): Promise<AdminMethod[]> {
  const ids = rows.map((row) => row.id);
  const [translations, links] = await Promise.all([
    queryInChunks(ids, (chunk) =>
      db
        .selectFrom("method_translation")
        .select(["methodId", "locale", "name", "summary", "description"])
        .where("methodId", "in", chunk)
        .execute(),
    ),
    queryInChunks(ids, (chunk) =>
      db
        .selectFrom("method_software")
        .select(["methodId", "softwareId"])
        .where("methodId", "in", chunk)
        .orderBy("softwareId")
        .execute(),
    ),
  ]);
  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    asset: assetUrl(row.photoAssetId),
    glyph: row.glyph,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    softwareIds: links.filter((link) => link.methodId === row.id).map((link) => link.softwareId),
    translations: byLocale(
      translations.filter((tr) => tr.methodId === row.id),
      (tr) => ({ name: tr.name, summary: tr.summary, description: tr.description }),
    ),
  }));
}
