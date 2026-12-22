import type { AdminNewsListItem, AdminNewsListQuery, AdminNewsListResponse } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";
import type { NewsKindCode, PublicNewsListQuery } from "@gmcan/contracts/public";
import { fold } from "@gmcan/contracts/text";
import { sql, type Selectable } from "kysely";

import { db, readBatch } from "../../db/client.js";
import type { NewsTable } from "../../db/schema.js";
import { ftsPrefixQuery } from "../../lib/fts.js";
import { labelEntries, NEWS_KIND_LABELS } from "../../lib/labels.js";
import { parseTranslations, translated } from "../../lib/translations.js";
import { assetUrl } from "../assets/urls.js";

const TEXT_COLUMNS = ["title", "summary", "bodyText"];

/** A filter on `news.id` for an FTS expression over one locale, or null when there is no expression. */
function matching(locale: Locale, match: string | null) {
  if (!match) return null;
  return sql<boolean>`news.id in (select newsId from news_fts where news_fts match ${match} and locale = ${locale})`;
}

/** Finds news by its own text, or null when `q` has no word. */
export function newsTextSearch(locale: Locale, q: string) {
  return matching(locale, ftsPrefixQuery(q, TEXT_COLUMNS));
}

/** Finds news by its text, its author or the name of its category, or null when `q` has no word. */
function newsSearch(locale: Locale, q: string) {
  const kindsNamed = (word: string) =>
    labelEntries(NEWS_KIND_LABELS)
      .filter(([, names]) => fold(names[locale]).startsWith(fold(word)))
      .map(([code]) => `kindCode : "${code}"`);
  return matching(locale, ftsPrefixQuery(q, [...TEXT_COLUMNS, "authorName"], kindsNamed));
}

/** The category's name in SQL, to sort by it. */
function kindLabel(locale: Locale) {
  const cases = labelEntries(NEWS_KIND_LABELS).map(
    ([code, names]) => sql`when ${sql.lit(code)} then ${sql.lit(names[locale])}`,
  );
  return sql<string>`case news.newsKindCode ${sql.join(cases, sql` `)} end`;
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
  const text = translated("news", locale);

  let base = db
    .selectFrom("news")
    .leftJoin("member", "member.id", "news.authorId")
    .where("news.statusCode", "=", "published");

  const search = newsSearch(locale, query.q ?? "");
  if (search) base = base.where(search);

  const groupsQuery = base
    .select(({ fn }) => [
      "news.newsKindCode as newsKindCode",
      newsYear.as("year"),
      fn.count<number>("news.id").as("count"),
    ])
    .groupBy(["news.newsKindCode", newsYear]);

  if (query.year !== undefined) base = base.where(newsYear, "=", query.year);
  if (query.newsKindCode !== undefined) base = base.where("news.newsKindCode", "=", query.newsKindCode);

  const rowsQuery = base
    .select([
      "news.id as id",
      "news.slug as slug",
      "member.slug as authorSlug",
      text("title").as("title"),
      text("summary").as("summary"),
      "news.publishedAt as publishedAt",
      "news.authorId as authorId",
      "news.newsKindCode as newsKindCode",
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

  const [groups, rows] = await readBatch([groupsQuery, rowsQuery]);

  const counts: Record<NewsKindCode, number> = { general: 0, research: 0, event: 0 };
  for (const group of groups) {
    if (query.year === undefined || group.year === query.year) counts[group.newsKindCode] += Number(group.count);
  }
  const total =
    query.newsKindCode === undefined ? counts.general + counts.research + counts.event : counts[query.newsKindCode];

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
        newsKindName: NEWS_KIND_LABELS[row.newsKindCode][locale],
      };
    }),
    total,
    years: newestFirst(groups.map((group) => group.year)),
    counts,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getPublicNewsDetail(slug: string, locale: Locale) {
  const text = translated("news", locale);
  const row = await db
    .selectFrom("news")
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
      "news.newsKindCode as newsKindCode",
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
    newsKindName: NEWS_KIND_LABELS[row.newsKindCode][locale],
  };
}

export async function listAdminNews(locale: Locale, query: AdminNewsListQuery): Promise<AdminNewsListResponse> {
  const offset = (query.page - 1) * query.pageSize;
  const text = translated("news", locale);
  let base = db.selectFrom("news").innerJoin("member", "member.id", "news.authorId");

  if (query.statusCode !== undefined) base = base.where("news.statusCode", "=", query.statusCode);
  if (query.newsKindCode !== undefined) base = base.where("news.newsKindCode", "=", query.newsKindCode);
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
      "news.newsKindCode as newsKindCode",
      "member.firstName as firstName",
      "member.lastName as lastName",
      "member.maternalName as maternalName",
      "member.photoAssetId as authorPhotoAssetId",
    ])
    .$if(query.sortBy === "publishedAt", (qb) => qb.orderBy("news.publishedAt", query.sortOrder))
    .$if(query.sortBy === "title", (qb) => qb.orderBy(text("title"), query.sortOrder))
    .$if(query.sortBy === "statusCode", (qb) => qb.orderBy("news.statusCode", query.sortOrder))
    .$if(query.sortBy === "authorName", (qb) => qb.orderBy("member.firstName", query.sortOrder))
    .$if(query.sortBy === "categoryName", (qb) => qb.orderBy(kindLabel(locale), query.sortOrder))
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
      newsKindCode: row.newsKindCode,
      categoryName: NEWS_KIND_LABELS[row.newsKindCode][locale],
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
    newsKindCode: row.newsKindCode,
    asset: assetUrl(row.photoAssetId),
    translations: parseTranslations("news", row),
  };
}
