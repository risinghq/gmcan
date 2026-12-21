import type { Locale } from "@gmcan/contracts/locale";
import { matchesQuery } from "@gmcan/contracts/text";

import { db } from "../db/client.js";
import { assetUrl } from "./assets/urls.js";
import { withMemberPhoto } from "./member/photo.js";
import { publicLocalizedMemberSelectQuery } from "./member/read-model.js";
import { newsSearchFilter } from "./news/queries.js";
import { listProjectsLocalized } from "./project/queries.js";
import { listPublications } from "./publication/queries.js";
import { venuesByPublicationIds } from "./publication/relations.js";

async function searchNewsRows(locale: Locale, q: string) {
  const filter = newsSearchFilter(locale, q, ["title", "summary", "bodyText"]);
  if (!filter) return [];
  return db
    .selectFrom("news")
    .innerJoin("news_translation", (join) =>
      join.onRef("news_translation.newsId", "=", "news.id").on("news_translation.locale", "=", locale),
    )
    .leftJoin("member", "member.id", "news.authorId")
    .select([
      "news.id",
      "news.slug",
      "news_translation.title as title",
      "news.publishedAt",
      "news.authorId",
      "news.newsKindCode",
      "news.statusCode",
      "news.photoAssetId",
      "member.firstName as authorFirstName",
      "member.lastName as authorLastName",
    ])
    .where(filter)
    .where("news.statusCode", "=", "published")
    .execute();
}

async function searchPublications(locale: Locale, q: string) {
  const publications = await listPublications(locale);
  const venues = await venuesByPublicationIds(
    publications.map((publication) => publication.id),
    locale,
  );
  return publications.filter((publication) =>
    matchesQuery(q, [
      publication.title,
      publication.abstract,
      ...publication.authors.map((author) => author.name),
      ...(venues.get(publication.id) ?? []),
    ]),
  );
}

async function searchProjects(locale: Locale, q: string) {
  const projects = await listProjectsLocalized(locale);
  return projects.filter((project) =>
    matchesQuery(q, [
      project.title,
      project.code,
      project.description,
      project.researchLine,
      project.fundingSource,
      ...project.members.map((member) => member.name),
    ]),
  );
}

async function searchMembers(locale: Locale, q: string) {
  const members = await publicLocalizedMemberSelectQuery(locale).execute();
  return members.filter((member) => matchesQuery(q, [member.firstName, member.lastName, member.maternalName]));
}

const NO_RESULTS = { publications: [], members: [], news: [], projects: [] };

export async function globalSearch(q: string, types: Set<string>, locale: Locale) {
  if (q.length < 2) return NO_RESULTS;

  const [publications, members, newsRows, projects] = await Promise.all([
    types.has("publications") ? searchPublications(locale, q) : [],
    types.has("members") ? searchMembers(locale, q) : [],
    types.has("news") ? searchNewsRows(locale, q) : [],
    types.has("projects") ? searchProjects(locale, q) : [],
  ]);

  return {
    publications,
    members: members.map((row) => withMemberPhoto(row)),
    news: newsRows.map((row) =>
      Object.assign(row, {
        asset: assetUrl(row.photoAssetId),
        authorName: [row.authorFirstName, row.authorLastName].filter(Boolean).join(" "),
      }),
    ),
    projects,
  };
}
