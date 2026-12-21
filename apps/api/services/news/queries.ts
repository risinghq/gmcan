import type { AdminNewsListItem, AdminNewsListQuery, AdminNewsListResponse } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";
import type { NewsKindCode, PublicNewsListQuery } from "@gmcan/contracts/public";
import { sql, type Selectable } from "kysely";

import { db } from "../../db/client.js";
import type { NewsTable } from "../../db/schema.js";
import { ftsPrefixQuery } from "../../lib/fts.js";
import { byLocale } from "../../lib/translations.js";
import { assetUrl } from "../assets/urls.js";

type NewsFtsColumn = "title" | "summary" | "bodyText" | "authorName" | "kindName";

/** A filter on `news.id` for news whose `locale` text matches `q`, or null when `q` has no word. */
export function newsSearchFilter(locale: Locale, q: string, columns?: readonly NewsFtsColumn[]) {
  const match = ftsPrefixQuery(q, columns);
  if (!match) return null;
  return sql<boolean>`news.id in (select newsId from news_fts where news_fts match ${match} and locale = ${locale})`;
}

const newsYear = sql<string>`substr(news.publishedAt, 1, 4)`;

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

  let base = db
    .selectFrom("news")
    .innerJoin("news_translation", (join) =>
      join.onRef("news_translation.newsId", "=", "news.id").on("news_translation.locale", "=", locale),
    )
    .leftJoin("member", "member.id", "news.authorId")
    .leftJoin("news_kind", "news_kind.code", "news.newsKindCode")
    .leftJoin("news_kind_translation", (join) =>
      join
        .onRef("news_kind_translation.newsKindCode", "=", "news.newsKindCode")
        .on("news_kind_translation.locale", "=", locale),
    )
    .where("news.statusCode", "=", "published");

  const search = newsSearchFilter(locale, query.q ?? "");
  if (search) base = base.where(search);

  const groups = await base
    .select(({ fn }) => [
      "news.newsKindCode as newsKindCode",
      newsYear.as("year"),
      fn.count<number>("news.id").as("count"),
    ])
    .groupBy(["news.newsKindCode", newsYear])
    .execute();
  const counts: Record<NewsKindCode, number> = { general: 0, research: 0, event: 0 };
  for (const group of groups) {
    if (query.year === undefined || group.year === query.year) counts[group.newsKindCode] += Number(group.count);
  }

  if (query.year !== undefined) base = base.where(newsYear, "=", query.year);
  if (query.newsKindCode !== undefined) base = base.where("news.newsKindCode", "=", query.newsKindCode);

  const totalRow = await base.select(({ fn }) => fn.count<number>("news.id").as("count")).executeTakeFirstOrThrow();

  const rows = await base
    .select([
      "news.id as id",
      "news.slug as slug",
      "member.slug as authorSlug",
      "news_translation.title as title",
      "news_translation.summary as summary",
      "news.publishedAt as publishedAt",
      "news.authorId as authorId",
      "news.newsKindCode as newsKindCode",
      "member.firstName as firstName",
      "member.lastName as lastName",
      "member.maternalName as maternalName",
      "member.photoAssetId as authorPhotoAssetId",
      "news.photoAssetId as photoAssetId",
      "news_kind_translation.name as newsKindName",
    ])
    .$if(query.sortBy === "publishedAt", (qb) => qb.orderBy("news.publishedAt", query.sortOrder))
    .$if(query.sortBy === "title", (qb) => qb.orderBy("news_translation.title", query.sortOrder))
    .orderBy("news.id", "desc")
    .limit(query.pageSize)
    .offset(offset)
    .execute();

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
        newsKindCode: row.newsKindCode,
        authorName: author.authorName,
        authorPhotoUrl: author.authorPhotoUrl,
        newsKindName: row.newsKindName ?? "",
      };
    }),
    total: Number(totalRow.count),
    years: newestFirst(groups.map((group) => group.year)),
    counts,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getPublicNewsDetail(slug: string, locale: Locale) {
  const row = await db
    .selectFrom("news")
    .innerJoin("news_translation", (join) =>
      join.onRef("news_translation.newsId", "=", "news.id").on("news_translation.locale", "=", locale),
    )
    .leftJoin("member", "member.id", "news.authorId")
    .leftJoin("news_kind", "news_kind.code", "news.newsKindCode")
    .leftJoin("news_kind_translation", (join) =>
      join
        .onRef("news_kind_translation.newsKindCode", "=", "news.newsKindCode")
        .on("news_kind_translation.locale", "=", locale),
    )
    .select([
      "news.id as id",
      "news.slug as slug",
      "member.slug as authorSlug",
      "news_translation.title as title",
      "news_translation.summary as summary",
      "news_translation.body as body",
      "news.statusCode as statusCode",
      "news.publishedAt as publishedAt",
      "news.authorId as authorId",
      "news.newsKindCode as newsKindCode",
      "news.updatedAt as updatedAt",
      "news.createdAt as createdAt",
      "member.firstName as firstName",
      "member.lastName as lastName",
      "member.maternalName as maternalName",
      "member.photoAssetId as authorPhotoAssetId",
      "news.photoAssetId as photoAssetId",
      "news_kind_translation.name as newsKindName",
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
    newsKindName: row.newsKindName ?? "",
  };
}

export async function listAdminNews(locale: Locale, query: AdminNewsListQuery): Promise<AdminNewsListResponse> {
  const offset = (query.page - 1) * query.pageSize;
  let base = db
    .selectFrom("news")
    .innerJoin("news_translation", (join) =>
      join.onRef("news_translation.newsId", "=", "news.id").on("news_translation.locale", "=", locale),
    )
    .innerJoin("news_kind", "news_kind.code", "news.newsKindCode")
    .leftJoin("news_kind_translation", (join) =>
      join
        .onRef("news_kind_translation.newsKindCode", "=", "news.newsKindCode")
        .on("news_kind_translation.locale", "=", locale),
    )
    .innerJoin("member", "member.id", "news.authorId");

  if (query.statusCode !== undefined) base = base.where("news.statusCode", "=", query.statusCode);
  if (query.newsKindCode !== undefined) base = base.where("news.newsKindCode", "=", query.newsKindCode);
  if (query.authorId !== undefined) base = base.where("news.authorId", "=", query.authorId);
  if (query.year !== undefined) base = base.where(newsYear, "=", query.year);
  const search = newsSearchFilter(locale, query.q ?? "");
  if (search) base = base.where(search);

  const totalRow = await base.select(({ fn }) => fn.count<number>("news.id").as("count")).executeTakeFirstOrThrow();

  const rows = await base
    .select([
      "news.id as id",
      "news_translation.title as title",
      "news.publishedAt as publishedAt",
      "news.statusCode as statusCode",
      "news.authorId as authorId",
      "news.newsKindCode as newsKindCode",
      "news_kind_translation.name as categoryName",
      "member.firstName as firstName",
      "member.lastName as lastName",
      "member.maternalName as maternalName",
      "member.photoAssetId as authorPhotoAssetId",
    ])
    .$if(query.sortBy === "publishedAt", (qb) => qb.orderBy("news.publishedAt", query.sortOrder))
    .$if(query.sortBy === "title", (qb) => qb.orderBy("news_translation.title", query.sortOrder))
    .$if(query.sortBy === "statusCode", (qb) => qb.orderBy("news.statusCode", query.sortOrder))
    .$if(query.sortBy === "authorName", (qb) => qb.orderBy("member.firstName", query.sortOrder))
    .$if(query.sortBy === "categoryName", (qb) => qb.orderBy("news_kind_translation.name", query.sortOrder))
    .orderBy("news.id", "desc")
    .limit(query.pageSize)
    .offset(offset)
    .execute();

  const items: AdminNewsListItem[] = rows.map((row) => {
    const author = newsAuthor(row);
    return {
      id: row.id,
      title: row.title,
      publishedAt: row.publishedAt,
      statusCode: row.statusCode,
      authorId: row.authorId,
      newsKindCode: row.newsKindCode,
      categoryName: row.categoryName,
      authorName: author.authorName,
      authorPhotoUrl: author.authorPhotoUrl,
    };
  });

  const yearRows = await db.selectFrom("news").select(newsYear.as("year")).distinct().execute();
  const years = newestFirst(yearRows.map((row) => row.year));

  return { items, total: Number(totalRow.count), years, page: query.page, pageSize: query.pageSize };
}

export async function getNewsItem(id: number) {
  return db.selectFrom("news").selectAll().where("id", "=", id).executeTakeFirst();
}

export async function toAdminNewsView(row: Selectable<NewsTable>) {
  const translations = await db
    .selectFrom("news_translation")
    .select(["locale", "title", "summary", "body"])
    .where("newsId", "=", row.id)
    .execute();

  return {
    id: row.id,
    statusCode: row.statusCode,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    createdAt: row.createdAt,
    authorId: row.authorId,
    newsKindCode: row.newsKindCode,
    asset: assetUrl(row.photoAssetId),
    translations: byLocale(translations, (tr) => ({ title: tr.title, summary: tr.summary, body: tr.body })),
  };
}
