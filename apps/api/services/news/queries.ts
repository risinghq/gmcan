import type { AdminNewsListItem, AdminNewsListQuery, AdminNewsListResponse } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";
import type { PublicNewsListQuery } from "@gmcan/contracts/public";
import { sql, type Selectable } from "kysely";

import { db, readBatch } from "../../db/client.js";
import type { NewsTable } from "../../db/schema.js";
import { ftsPrefixQuery } from "../../lib/fts.js";
import { parseTranslations, translated } from "../../lib/translations.js";
import { assetUrl } from "../assets/urls.js";
import { newsKindsQuery } from "../news-kind/queries.js";

const SEARCHED_COLUMNS = ["title", "summary", "bodyText", "authorName", "kindName"];

/** A filter on `news.id` for an FTS expression over one locale, or null when there is no expression. */
function matching(locale: Locale, match: string | null) {
  if (!match) return null;
  return sql<boolean>`news.id in (select newsId from news_fts where news_fts match ${match} and locale = ${locale})`;
}

/** Finds news by its text, its author or the name of its category, or null when `q` has no word. */
export function newsSearch(locale: Locale, q: string) {
  return matching(locale, ftsPrefixQuery(q, SEARCHED_COLUMNS));
}

const newsYear = sql<string>`substr(news.publishedAt, 1, 4)`;

const sum = (counts: readonly number[]) => counts.reduce((total, count) => total + count, 0);

const newestFirst = (years: readonly string[]) => [...new Set(years)].toSorted().toReversed();

type NewsAuthorRow = {
  firstName: string | null;
  lastName: string | null;
  maternalName: string | null;
  authorPhotoAssetId: number | null;
};

function newsAuthor(row: NewsAuthorRow) {
  const authorName = [row.firstName, row.lastName, row.maternalName].filter(Boolean).join(" ");
  return { authorName, authorPhotoUrl: assetUrl(row.authorPhotoAssetId) };
}

export async function listPublicNews(locale: Locale, query: PublicNewsListQuery) {
  const offset = (query.page - 1) * query.pageSize;
  const text = translated("news", locale);
  const kind = translated("news_kind", locale);

  let base = db
    .selectFrom("news")
    .innerJoin("news_kind", "news_kind.id", "news.newsKindId")
    .leftJoin("member", "member.id", "news.authorId")
    .where("news.statusCode", "=", "published");

  const search = newsSearch(locale, query.q ?? "");
  if (search) base = base.where(search);

  const groupsQuery = base
    .select(({ fn }) => ["news.newsKindId as newsKindId", newsYear.as("year"), fn.count<number>("news.id").as("count")])
    .groupBy(["news.newsKindId", newsYear]);

  if (query.year !== undefined) base = base.where(newsYear, "=", query.year);
  if (query.newsKindId !== undefined) base = base.where("news.newsKindId", "=", query.newsKindId);

  const rowsQuery = base
    .select([
      "news.id as id",
      "news.slug as slug",
      "member.slug as authorSlug",
      text("title").as("title"),
      text("summary").as("summary"),
      "news.publishedAt as publishedAt",
      "news.authorId as authorId",
      "news.newsKindId as newsKindId",
      kind("name").as("newsKindName"),
      "member.firstName as firstName",
      "member.lastName as lastName",
      "member.maternalName as maternalName",
      "member.photoAssetId as authorPhotoAssetId",
      "news.photoAssetId as photoAssetId",
    ])
    .$if(query.sortBy === "publishedAt", (qb) => qb.orderBy("news.publishedAt", query.sortOrder))
    .$if(query.sortBy === "title", (qb) => qb.orderBy(text("title"), query.sortOrder))
    .orderBy("news.id", "desc")
    .limit(query.pageSize)
    .offset(offset);

  const [groups, rows, kindRows] = await readBatch([groupsQuery, rowsQuery, newsKindsQuery(locale)]);

  const inYear = groups.filter((group) => query.year === undefined || group.year === query.year);
  const kinds = kindRows.map(({ id, name }) => ({
    id,
    name,
    count: sum(inYear.filter((group) => group.newsKindId === id).map((group) => Number(group.count))),
  }));
  const chosen = kinds.filter(({ id }) => query.newsKindId === undefined || id === query.newsKindId);

  return {
    items: rows.map((row) => {
      const author = newsAuthor(row);
      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        summary: row.summary,
        publishedAt: row.publishedAt,
        asset: assetUrl(row.photoAssetId),
        authorId: row.authorId,
        authorSlug: row.authorSlug ?? "",
        newsKindId: row.newsKindId,
        authorName: author.authorName,
        authorPhotoUrl: author.authorPhotoUrl,
        newsKindName: row.newsKindName,
      };
    }),
    total: sum(chosen.map(({ count }) => count)),
    years: newestFirst(groups.map((group) => group.year)),
    kinds,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getPublicNewsDetail(slug: string, locale: Locale) {
  const text = translated("news", locale);
  const kind = translated("news_kind", locale);
  const row = await db
    .selectFrom("news")
    .innerJoin("news_kind", "news_kind.id", "news.newsKindId")
    .leftJoin("member", "member.id", "news.authorId")
    .select([
      "news.id as id",
      "news.slug as slug",
      "member.slug as authorSlug",
      text("title").as("title"),
      text("summary").as("summary"),
      text("body").as("body"),
      "news.statusCode as statusCode",
      "news.publishedAt as publishedAt",
      "news.authorId as authorId",
      "news.newsKindId as newsKindId",
      kind("name").as("newsKindName"),
      "news.updatedAt as updatedAt",
      "news.createdAt as createdAt",
      "member.firstName as firstName",
      "member.lastName as lastName",
      "member.maternalName as maternalName",
      "member.photoAssetId as authorPhotoAssetId",
      "news.photoAssetId as photoAssetId",
    ])
    .where("news.slug", "=", slug)
    .where("news.statusCode", "=", "published")
    .executeTakeFirst();

  if (!row) return null;

  return {
    ...row,
    authorSlug: row.authorSlug ?? "",
    asset: assetUrl(row.photoAssetId),
    ...newsAuthor(row),
    newsKindName: row.newsKindName,
  };
}

export async function listAdminNews(locale: Locale, query: AdminNewsListQuery): Promise<AdminNewsListResponse> {
  const offset = (query.page - 1) * query.pageSize;
  const text = translated("news", locale);
  const kind = translated("news_kind", locale);
  let base = db
    .selectFrom("news")
    .innerJoin("news_kind", "news_kind.id", "news.newsKindId")
    .innerJoin("member", "member.id", "news.authorId");

  if (query.statusCode !== undefined) base = base.where("news.statusCode", "=", query.statusCode);
  if (query.newsKindId !== undefined) base = base.where("news.newsKindId", "=", query.newsKindId);
  if (query.authorId !== undefined) base = base.where("news.authorId", "=", query.authorId);
  if (query.year !== undefined) base = base.where(newsYear, "=", query.year);
  const search = newsSearch(locale, query.q ?? "");
  if (search) base = base.where(search);

  const totalQuery = base.select(({ fn }) => fn.count<number>("news.id").as("count"));

  const rowsQuery = base
    .select([
      "news.id as id",
      text("title").as("title"),
      "news.publishedAt as publishedAt",
      "news.statusCode as statusCode",
      "news.authorId as authorId",
      "news.newsKindId as newsKindId",
      kind("name").as("newsKindName"),
      "member.firstName as firstName",
      "member.lastName as lastName",
      "member.maternalName as maternalName",
      "member.photoAssetId as authorPhotoAssetId",
    ])
    .$if(query.sortBy === "publishedAt", (qb) => qb.orderBy("news.publishedAt", query.sortOrder))
    .$if(query.sortBy === "title", (qb) => qb.orderBy(text("title"), query.sortOrder))
    .$if(query.sortBy === "statusCode", (qb) => qb.orderBy("news.statusCode", query.sortOrder))
    .$if(query.sortBy === "authorName", (qb) => qb.orderBy("member.firstName", query.sortOrder))
    .$if(query.sortBy === "categoryName", (qb) => qb.orderBy(kind("name"), query.sortOrder))
    .orderBy("news.id", "desc")
    .limit(query.pageSize)
    .offset(offset);

  const yearsQuery = db.selectFrom("news").select(newsYear.as("year")).distinct();

  const [totals, rows, yearRows] = await readBatch([totalQuery, rowsQuery, yearsQuery]);

  const items: AdminNewsListItem[] = rows.map((row) => {
    const author = newsAuthor(row);
    return {
      id: row.id,
      title: row.title,
      publishedAt: row.publishedAt,
      statusCode: row.statusCode,
      authorId: row.authorId,
      newsKindId: row.newsKindId,
      categoryName: row.newsKindName,
      authorName: author.authorName,
      authorPhotoUrl: author.authorPhotoUrl,
    };
  });

  const years = newestFirst(yearRows.map((row) => row.year));

  return { items, total: Number(totals[0]?.count ?? 0), years, page: query.page, pageSize: query.pageSize };
}

export async function getNewsItem(id: number) {
  return db.selectFrom("news").selectAll().where("id", "=", id).executeTakeFirst();
}

export function toAdminNewsView(row: Selectable<NewsTable>) {
  return {
    id: row.id,
    statusCode: row.statusCode,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    createdAt: row.createdAt,
    authorId: row.authorId,
    newsKindId: row.newsKindId,
    asset: assetUrl(row.photoAssetId),
    translations: parseTranslations("news", row),
  };
}
