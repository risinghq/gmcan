import type { SearchGroup } from "@app/public/search/query";
import type { GlobalSearchResults, LookupData } from "@gmcan/contracts/public";

import { dateText } from "./date";
import type { Site } from "./language";
import { memberName } from "./member-name";
import { type PublicationEntry, publicationEntry } from "./publications";

export interface SearchHit {
  group: SearchGroup;
  type: string;
  meta: string;
  title: string;
  link: string;
  external: boolean;
  sub: string;
  pdf?: PublicationEntry["pdf"];
}

type Item<K extends keyof GlobalSearchResults> = GlobalSearchResults[K][number];

const joined = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");
const names = (people: readonly { name: string }[]) => people.map(({ name }) => name).join(", ");
const year = (date: string) => date.slice(0, 4);

function publicationHit(item: Item<"publications">, lookup: LookupData, site: Site): SearchHit {
  const pub = publicationEntry(item, lookup, site);
  const source = (pub.doi ? `https://doi.org/${pub.doi}` : pub.url) ?? pub.pdf?.inline;
  const listing = new URLSearchParams({ type: pub.kindCode, q: pub.title });
  return {
    group: "publications",
    type: pub.kindLabel,
    meta: joined(year(pub.publishedAt), pub.venue),
    title: pub.title,
    link: source ?? `${site.href("/publications")}?${listing}`,
    external: Boolean(source),
    sub: names(pub.authors),
    pdf: pub.pdf,
  };
}

function projectHit(project: Item<"projects">, { t, href }: Site): SearchHit {
  const start = year(project.startDate);
  const listing = new URLSearchParams({ ...(project.endDate && { status: "finished" }), q: project.code });
  return {
    group: "projects",
    type: project.endDate ? t("Proyecto concluido", "Finished project") : t("Proyecto en curso", "Ongoing project"),
    meta: joined(
      project.code,
      project.endDate ? `${start} – ${year(project.endDate)}` : t(`desde ${start}`, `since ${start}`),
    ),
    title: project.title,
    link: `${href("/projects")}?${listing}`,
    external: false,
    sub: joined(project.researchLine, names(project.members)),
  };
}

function memberHit(member: Item<"members">, lookup: LookupData, { t, href }: Site): SearchHit {
  return {
    group: "members",
    type: t("Miembro", "Member"),
    meta: lookup.memberTypes.find(({ code }) => code === member.memberTypeCode)?.nameSingular ?? "",
    title: memberName(member, lookup),
    link: href(`/members/${member.slug}`),
    external: false,
    sub: "",
  };
}

function newsHit(news: Item<"news">, { t, href, language }: Site): SearchHit {
  return {
    group: "news",
    type: t("Noticia", "News"),
    meta: dateText(news.publishedAt, "day", language),
    title: news.title,
    link: href(`/news/${news.slug}`),
    external: false,
    sub: news.authorName ? t(`Por ${news.authorName}`, `By ${news.authorName}`) : "",
  };
}

/** Every result as one list, in the order the page shows the groups. */
export function searchHits(results: GlobalSearchResults, lookup: LookupData, site: Site): SearchHit[] {
  return [
    ...results.publications.map((item) => publicationHit(item, lookup, site)),
    ...results.projects.map((item) => projectHit(item, site)),
    ...results.members.map((item) => memberHit(item, lookup, site)),
    ...results.news.map((item) => newsHit(item, site)),
  ];
}
