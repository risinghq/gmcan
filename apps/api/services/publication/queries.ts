import type {
  AdminPublication,
  AdminPublicationListItem,
  AdminPublicationListQuery,
  PublicationAuthorWrite,
} from "@gmcan/contracts/admin";
import { DEFAULT_LOCALE, type Locale } from "@gmcan/contracts/locale";
import type { PublicationCounts, PublicPublicationWithAuthors } from "@gmcan/contracts/public";

import { db, queryInChunks } from "../../db/client.js";
import type { PublicationKindCode } from "../../db/schema.js";
import { byLocale } from "../../lib/translations.js";
import { assetLinks, assetUrl } from "../assets/urls.js";
import { memberFullName } from "../member/name.js";
import {
  adminSubtypeByPublicationIds,
  authorsByPublicationIds,
  researchLineIdsByPublicationIds,
  subtypeByPublicationIds,
} from "./relations.js";

export interface PublicPublicationFilter {
  id?: number;
  /** Keeps the publications linked to at least one research line. */
  onResearchLine?: boolean;
  kindCode?: PublicationKindCode;
  eventId?: number;
  journalId?: number;
  universityId?: number;
  memberId?: number;
  /** Matches the title or abstract in the requested locale. */
  q?: string;
  /** Keeps only the most recent publications. */
  limit?: number;
}

export async function listPublications(
  locale: Locale,
  filter: PublicPublicationFilter = {},
): Promise<PublicPublicationWithAuthors[]> {
  let query = db
    .selectFrom("publication")
    .innerJoin("publication_translation", (join) =>
      join
        .onRef("publication_translation.publicationId", "=", "publication.id")
        .on("publication_translation.locale", "=", locale),
    )
    .leftJoin("conference_paper", "conference_paper.publicationId", "publication.id")
    .leftJoin("journal_article", "journal_article.publicationId", "publication.id")
    .leftJoin("thesis", "thesis.publicationId", "publication.id")
    .select([
      "publication.id as id",
      "publication.kindCode as kindCode",
      "publication_translation.title as title",
      "publication_translation.abstract as abstract",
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
  if (filter.eventId) query = query.where("conference_paper.eventId", "=", filter.eventId);
  if (filter.journalId) query = query.where("journal_article.journalId", "=", filter.journalId);
  if (filter.universityId) query = query.where("thesis.universityId", "=", filter.universityId);
  if (filter.q) {
    const like = `%${filter.q}%`;
    query = query.where((eb) =>
      eb.or([eb("publication_translation.title", "like", like), eb("publication_translation.abstract", "like", like)]),
    );
  }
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
  const [subtypes, authorsById, linesById] = await Promise.all([
    subtypeByPublicationIds(ids),
    authorsByPublicationIds(ids),
    researchLineIdsByPublicationIds(ids),
  ]);

  return publications.map((row) => {
    const subtype = subtypes.get(row.id);
    if (!subtype) throw new Error(`Publication ${row.id} is missing subtype data`);

    return {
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
      subtype,
      researchLineIds: linesById.get(row.id) ?? [],
      authors: authorsById.get(row.id) ?? [],
    } satisfies PublicPublicationWithAuthors;
  });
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
  let query = db
    .selectFrom("publication")
    .innerJoin("publication_translation", (join) =>
      join
        .onRef("publication_translation.publicationId", "=", "publication.id")
        .on("publication_translation.locale", "=", locale),
    )
    .leftJoin("conference_paper", "conference_paper.publicationId", "publication.id")
    .leftJoin("journal_article", "journal_article.publicationId", "publication.id")
    .leftJoin("thesis", "thesis.publicationId", "publication.id")
    .select([
      "publication.id as id",
      "publication.kindCode as kindCode",
      "publication_translation.title as title",
      "publication.publishedAt as publishedAt",
      "publication.doi as doi",
    ]);

  if (filter.kindCode) query = query.where("publication.kindCode", "=", filter.kindCode);
  if (filter.eventId) query = query.where("conference_paper.eventId", "=", filter.eventId);
  if (filter.journalId) query = query.where("journal_article.journalId", "=", filter.journalId);
  if (filter.universityId) query = query.where("thesis.universityId", "=", filter.universityId);
  if (filter.q) {
    const like = `%${filter.q}%`;
    query = query.where((eb) => eb("publication_translation.title", "like", like));
  }
  const publications = await query.orderBy("publication.publishedAt", "desc").execute();
  if (publications.length === 0) return [];

  const ids = publications.map((publication) => publication.id);
  const [subtypes, authorRows] = await Promise.all([
    adminSubtypeByPublicationIds(ids, locale),
    queryInChunks(ids, (chunk) =>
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
    ),
  ]);

  const firstAuthorRowsByPublication = new Map<
    number,
    {
      externalName: string | null;
      memberId: number | null;
      firstName: string | null;
      lastName: string | null;
      maternalName: string | null;
      photoAssetId: number | null;
    }
  >();
  for (const row of authorRows) {
    if (firstAuthorRowsByPublication.has(row.publicationId)) continue;
    firstAuthorRowsByPublication.set(row.publicationId, row);
  }
  const firstAuthorByPublication = new Map(
    [...firstAuthorRowsByPublication].map(([publicationId, row]) => {
      const name = row.memberId ? memberFullName(row) : (row.externalName ?? "");
      return [publicationId, { name, photoUrl: assetUrl(row.photoAssetId) }];
    }),
  );

  return publications.map((publication) => {
    const subtype = subtypes.get(publication.id);
    if (!subtype) throw new Error(`Publication ${publication.id} is missing admin subtype data`);
    const eventName = subtype.kindCode === "conference_paper" ? subtype.conferencePaper.eventName : "";
    const journalName = subtype.kindCode === "journal_article" ? subtype.journalArticle.journalName : "";
    const universityName = subtype.kindCode === "thesis" ? subtype.thesis.universityName : "";
    const thesisKindName = subtype.kindCode === "thesis" ? subtype.thesis.thesisKindName : "";
    const firstAuthor = firstAuthorByPublication.get(publication.id);

    return {
      id: publication.id,
      title: publication.title,
      kindCode: publication.kindCode,
      subtype,
      eventName,
      journalName,
      universityName,
      thesisKindName,
      doi: publication.doi,
      publishedAt: publication.publishedAt,
      firstAuthorName: firstAuthor?.name ?? "",
      firstAuthorPhotoUrl: firstAuthor?.photoUrl ?? null,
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

  const [translations, subtypes, authors, researchLines] = await Promise.all([
    db
      .selectFrom("publication_translation")
      .select(["locale", "title", "abstract"])
      .where("publicationId", "=", id)
      .execute(),
    subtypeByPublicationIds([id]),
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
  const subtype = subtypes.get(id);
  if (!subtype) throw new Error(`Publication ${id} has no subtype row`);

  return {
    id: publication.id,
    doi: publication.doi,
    url: publication.url,
    publishedAt: publication.publishedAt,
    createdAt: publication.createdAt,
    updatedAt: publication.updatedAt,
    subtype,
    authors: authors.map(toAuthorWrite),
    researchLineIds: researchLines.map((row) => row.researchLineId),
    translations: byLocale(translations, (tr) => ({ title: tr.title, abstract: tr.abstract })),
    asset: assetUrl(publication.fileAssetId),
  };
}
