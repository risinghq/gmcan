import type { Locale } from "@gmcan/contracts/locale";
import { matchesQuery } from "@gmcan/contracts/text";

import { db } from "../db/client.js";
import { PUBLICATION_KIND_LABELS, THESIS_KIND_LABELS } from "../lib/labels.js";
import { translated } from "../lib/translations.js";
import { assetUrl } from "./assets/urls.js";
import { publicLocalizedMemberSelectQuery, publicMember } from "./member/read-model.js";
import { newsSearch } from "./news/queries.js";
import { listProjectsLocalized } from "./project/queries.js";
import { listPublications } from "./publication/queries.js";
import { venuesByPublicationIds } from "./publication/relations.js";

async function searchNewsRows(locale: Locale, q: string) {
  const filter = newsSearch(locale, q);
  if (!filter) return [];
  return db
    .selectFrom("news")
    .leftJoin("member", "member.id", "news.authorId")
    .select([
      "news.id",
      "news.slug",
      translated("news", locale)("title").as("title"),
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
    .orderBy("news.publishedAt", "desc")
    .execute();
}

async function searchPublications(locale: Locale, q: string) {
  const publications = await listPublications(locale);
  const venues = await venuesByPublicationIds(
    publications.map((publication) => publication.id),
    locale,
  );
  return publications.filter((publication) => {
    const degree = publication.subtype.kindCode === "thesis" ? publication.subtype.thesis.thesisKindCode : null;
    return matchesQuery(q, [
      publication.title,
      publication.abstract,
      publication.publishedAt.slice(0, 4),
      PUBLICATION_KIND_LABELS[publication.kindCode][locale],
      degree && THESIS_KIND_LABELS[degree][locale],
      ...publication.authors.map((author) => author.name),
      ...(venues.get(publication.id) ?? []),
    ]);
  });
}

async function searchProjects(locale: Locale, q: string) {
  const projects = await listProjectsLocalized(locale);
  return projects
    .filter((project) =>
      matchesQuery(q, [
        project.title,
        project.code,
        project.description,
        project.researchLine,
        project.fundingSourceCode !== "none" ? project.fundingSource : null,
        ...project.members.map((member) => member.name),
      ]),
    )
    .toSorted((a, b) => b.startDate.localeCompare(a.startDate));
}

async function searchMembers(locale: Locale, q: string) {
  const members = await publicLocalizedMemberSelectQuery(locale)
    .orderBy("member.lastName")
    .orderBy("member.firstName")
    .execute();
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
    members: members.map((row) => publicMember(row)),
    news: newsRows.map((row) =>
      Object.assign(row, {
        asset: assetUrl(row.photoAssetId),
        authorName: [row.authorFirstName, row.authorLastName].filter(Boolean).join(" "),
      }),
    ),
    projects,
  };
}
