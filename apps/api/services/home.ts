import type { Locale } from "@gmcan/contracts/locale";
import { HOME_NEWS, HOME_PROJECTS, HOME_PUBLICATIONS, type PublicHome } from "@gmcan/contracts/public";

import { listAboutLocalized, listGroupsLocalized } from "./group/queries.js";
import { listMembersLocalized } from "./member/queries.js";
import { listPublicNews } from "./news/queries.js";
import { listProjectsLocalized } from "./project/queries.js";
import { countPublicationsByKind, listPublications } from "./publication/queries.js";
import { listMethodTopics, listResearchLineTopics } from "./research/queries.js";

async function groupPhoto(locale: Locale): Promise<string | null> {
  const [group] = await listGroupsLocalized(locale);
  if (!group) return null;
  const [about] = await listAboutLocalized(group.id, locale);
  return about?.asset ?? null;
}

async function ongoingProjects(locale: Locale) {
  const projects = await listProjectsLocalized(locale);
  return projects
    .filter((project) => !project.endDate)
    .toSorted((a, b) => b.startDate.localeCompare(a.startDate))
    .slice(0, HOME_PROJECTS);
}

export async function getHome(locale: Locale): Promise<PublicHome> {
  const [members, publicationCounts, publications, projects, news, researchLines, methods, photo] = await Promise.all([
    listMembersLocalized(locale),
    countPublicationsByKind(),
    listPublications(locale, { limit: HOME_PUBLICATIONS }),
    ongoingProjects(locale),
    listPublicNews(locale, { sortBy: "publishedAt", sortOrder: "desc", page: 1, pageSize: HOME_NEWS }),
    listResearchLineTopics(locale),
    listMethodTopics(locale),
    groupPhoto(locale),
  ]);

  return {
    memberCount: members.filter((member) => !member.former).length,
    publicationCounts,
    publications,
    ongoingProjects: projects,
    news: news.items,
    newsCount: news.total,
    researchLines,
    methods,
    groupPhoto: photo,
  };
}
