import type {
  AdminPublication,
  AdminPublicationListItem,
  AdminPublicationListQuery,
  PublicationAuthorWrite,
} from "@gmcan/contracts/admin";
import { DEFAULT_LOCALE, type Locale } from "@gmcan/contracts/locale";
import type { PublicationCounts, PublicationKindCode, PublicPublicationWithAuthors } from "@gmcan/contracts/public";

import { db, queryInChunks } from "../../db/client.js";
import { THESIS_KIND_LABELS } from "../../lib/labels.js";
import { parseTranslations, translated } from "../../lib/translations.js";
import { assetLinks, assetUrl } from "../assets/urls.js";
import { memberFullName } from "../member/name.js";
import { authorsByPublicationIds, researchLineIdsByPublicationIds } from "./relations.js";
import { toAdminSubtype, toSubtype } from "./subtype.js";

export interface PublicPublicationFilter {
  id?: number;
  /** Keeps the publications linked to at least one research line. */
  onResearchLine?: boolean;
  kindCode?: PublicationKindCode;
  eventId?: number;
  journalId?: number;
  universityId?: number;
  memberId?: number;
  /** Keeps only the most recent publications. */
  limit?: number;
}

export async function listPublications(
  locale: Locale,
  filter: PublicPublicationFilter = {},
): Promise<PublicPublicationWithAuthors[]> {
  const text = translated("publication", locale);
  let query = db
    .selectFrom("publication")
    .select([
      "publication.id as id",
      "publication.kindCode as kindCode",
      "publication.journalId as journalId",
      "publication.issue as issue",
      "publication.eventId as eventId",
      "publication.universityId as universityId",
      "publication.thesisKindCode as thesisKindCode",
      text("title").as("title"),
      text("abstract").as("abstract"),
      "publication.doi as doi",
      "publication.url as url",
      "publication.publishedAt as publishedAt",
      "publication.updatedAt as updatedAt",
      "publication.createdAt as createdAt",
      "publication.fileAssetId as fileAssetId",
    ]);

  if (filter.id) query = query.where("publication.id", "=", filter.id);
  if (filter.onResearchLine) {
    query = query.where("publication.id", "in", db.selectFrom("publication_research_line").select("publicationId"));
  }
  if (filter.kindCode) query = query.where("publication.kindCode", "=", filter.kindCode);
  if (filter.eventId) query = query.where("publication.eventId", "=", filter.eventId);
  if (filter.journalId) query = query.where("publication.journalId", "=", filter.journalId);
  if (filter.universityId) query = query.where("publication.universityId", "=", filter.universityId);
  if (filter.memberId) {
    query = query
      .innerJoin("publication_author", "publication_author.publicationId", "publication.id")
      .where("publication_author.memberId", "=", filter.memberId);
  }

  query = query.orderBy("publication.publishedAt", "desc").orderBy("publication.id", "desc");
  if (filter.limit) query = query.limit(filter.limit);
  const publications = await query.execute();

  if (publications.length === 0) return [];
  const ids = publications.map((p) => p.id);
  const [authorsById, linesById] = await Promise.all([
    authorsByPublicationIds(ids),
    researchLineIdsByPublicationIds(ids),
  ]);

  return publications.map((row) => ({
    id: row.id,
    kindCode: row.kindCode,
    title: row.title,
    asset: assetLinks(row.fileAssetId),
    abstract: row.abstract,
    doi: row.doi,
    url: row.url,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    createdAt: row.createdAt,
    subtype: toSubtype(row),
    researchLineIds: linesById.get(row.id) ?? [],
    authors: authorsById.get(row.id) ?? [],
  }));
}

export async function countPublicationsByKind(): Promise<PublicationCounts> {
  const rows = await db
    .selectFrom("publication")
    .select(["kindCode", (eb) => eb.fn.countAll<number>().as("count")])
    .groupBy("kindCode")
    .execute();
  const counts: PublicationCounts = { journal_article: 0, conference_paper: 0, thesis: 0 };
  for (const row of rows) counts[row.kindCode] = Number(row.count);
  return counts;
}

export async function listAdminPublications(
  filter: AdminPublicationListQuery = {},
  locale: Locale = DEFAULT_LOCALE,
): Promise<AdminPublicationListItem[]> {
  const text = translated("publication", locale);
  let query = db
    .selectFrom("publication")
    .leftJoin("journal", "journal.id", "publication.journalId")
    .leftJoin("event", "event.id", "publication.eventId")
    .leftJoin("university", "university.id", "publication.universityId")
    .select([
      "publication.id as id",
      "publication.kindCode as kindCode",
      "publication.journalId as journalId",
      "publication.issue as issue",
      "publication.eventId as eventId",
      "publication.universityId as universityId",
      "publication.thesisKindCode as thesisKindCode",
      "journal.name as journalName",
      translated("event", locale)("name").$castTo<string | null>().as("eventName"),
      translated("university", locale)("name").$castTo<string | null>().as("universityName"),
      text("title").as("title"),
      "publication.publishedAt as publishedAt",
      "publication.doi as doi",
    ]);

  if (filter.kindCode) query = query.where("publication.kindCode", "=", filter.kindCode);
  if (filter.eventId) query = query.where("publication.eventId", "=", filter.eventId);
  if (filter.journalId) query = query.where("publication.journalId", "=", filter.journalId);
  if (filter.universityId) query = query.where("publication.universityId", "=", filter.universityId);
  if (filter.q) {
    const like = `%${filter.q}%`;
    query = query.where((eb) => eb(text("title"), "like", like));
  }
  const publications = await query.orderBy("publication.publishedAt", "desc").execute();
  if (publications.length === 0) return [];

  const ids = publications.map((publication) => publication.id);
  const authorRows = await queryInChunks(ids, (chunk) =>
    db
      .selectFrom("publication_author")
      .leftJoin("member", "member.id", "publication_author.memberId")
      .select([
        "publication_author.publicationId as publicationId",
        "publication_author.externalName as externalName",
        "publication_author.memberId as memberId",
        "member.firstName as firstName",
        "member.lastName as lastName",
        "member.maternalName as maternalName",
        "member.photoAssetId as photoAssetId",
      ])
      .where("publication_author.publicationId", "in", chunk)
      .orderBy("publication_author.publicationId", "asc")
      .orderBy("publication_author.authorOrder", "asc")
      .execute(),
  );

  const authorsByPublication = Map.groupBy(authorRows, (row) => row.publicationId);

  return publications.map((publication) => {
    const { thesisKindCode } = publication;
    const authors = authorsByPublication.get(publication.id) ?? [];
    const authorNames = authors.map((row) => (row.memberId ? memberFullName(row) : (row.externalName ?? "")));

    return {
      id: publication.id,
      title: publication.title,
      kindCode: publication.kindCode,
      subtype: toAdminSubtype(publication, locale),
      eventName: publication.eventName ?? "",
      journalName: publication.journalName ?? "",
      universityName: publication.universityName ?? "",
      thesisKindName: thesisKindCode ? THESIS_KIND_LABELS[thesisKindCode][locale] : "",
      doi: publication.doi,
      publishedAt: publication.publishedAt,
      firstAuthorName: authorNames[0] ?? "",
      firstAuthorPhotoUrl: assetUrl(authors[0]?.photoAssetId ?? null),
      authorNames,
    };
  });
}

export async function getPublication(id: number, locale: Locale) {
  return (await listPublications(locale, { id }))[0] ?? null;
}

function toAuthorWrite(row: {
  authorOrder: number;
  memberId: number | null;
  externalName: string | null;
}): PublicationAuthorWrite {
  return row.memberId !== null
    ? { kind: "registered", memberId: row.memberId, authorOrder: row.authorOrder }
    : { kind: "external", externalName: row.externalName ?? "", authorOrder: row.authorOrder };
}

export async function getAdminPublication(id: number): Promise<AdminPublication | null> {
  const publication = await db.selectFrom("publication").selectAll().where("id", "=", id).executeTakeFirst();
  if (!publication) return null;

  const [authors, researchLines] = await Promise.all([
    db
      .selectFrom("publication_author")
      .select(["authorOrder", "memberId", "externalName"])
      .where("publicationId", "=", id)
      .orderBy("authorOrder")
      .execute(),
    db
      .selectFrom("publication_research_line")
      .select("researchLineId")
      .where("publicationId", "=", id)
      .orderBy("researchLineId")
      .execute(),
  ]);

  return {
    id: publication.id,
    doi: publication.doi,
    url: publication.url,
    publishedAt: publication.publishedAt,
    createdAt: publication.createdAt,
    updatedAt: publication.updatedAt,
    subtype: toSubtype(publication),
    authors: authors.map(toAuthorWrite),
    researchLineIds: researchLines.map((row) => row.researchLineId),
    translations: parseTranslations("publication", publication),
    asset: assetUrl(publication.fileAssetId),
  };
}
