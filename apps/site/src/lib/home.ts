import type {
  LookupData,
  PublicHome,
  PublicProject,
  PublicPublicationWithAuthors,
} from "@gmcan/contracts/public";

import { dateText } from "./date";
import type { Site } from "./language";
import { publicationEntry } from "./publications";

const MAX_PEOPLE = 5;

export interface Counter {
  value: number;
  label: string;
  /** The Spanish path of the list the number counts. */
  path: string;
}

export interface WorkCard {
  kind: string;
  date: string;
  title: string;
  href: string;
  /** Whether the link leaves the site. */
  external: boolean;
  source: string | null;
  people: string;
  tag: string | null;
  reference: string | null;
}

export function homeCounters(
  { memberCount, publicationCounts }: Pick<PublicHome, "memberCount" | "publicationCounts">,
  { t }: Site,
): Counter[] {
  const counter = (value: number, path: string, one: string, many: string): Counter => ({
    value,
    path,
    label: value === 1 ? one : many,
  });
  return [
    counter(
      memberCount,
      "/members",
      t("investigador o estudiante", "researcher or student"),
      t("investigadores y estudiantes", "researchers and students"),
    ),
    counter(
      publicationCounts.journal_article,
      "/publications",
      t("artículo en revista indexada", "paper in an indexed journal"),
      t("artículos en revistas indexadas", "papers in indexed journals"),
    ),
    counter(
      publicationCounts.thesis,
      "/publications?type=thesis",
      t("tesis sustentada", "thesis defended"),
      t("tesis sustentadas", "theses defended"),
    ),
    counter(
      publicationCounts.conference_paper,
      "/publications?type=conference_paper",
      t("ponencia en congreso", "conference talk"),
      t("ponencias en congresos", "conference talks"),
    ),
  ];
}

export function peopleLine(names: readonly string[], { t }: Site): string {
  const listed = names.slice(0, MAX_PEOPLE).join(", ");
  const hidden = names.length - MAX_PEOPLE;
  return hidden > 0 ? t(`${listed} y ${hidden} más`, `${listed} and ${hidden} more`) : listed;
}

export function projectCard(project: PublicProject, site: Site): WorkCard {
  const { t, href, language } = site;
  const since = dateText(project.startDate, "month", language);
  return {
    kind: t("Proyecto en curso", "Ongoing project"),
    date: t(`desde ${since}`, `since ${since}`),
    title: project.title,
    href: href("/projects"),
    external: false,
    source: project.fundingSource
      ? t(`Financiado por ${project.fundingSource}`, `Funded by ${project.fundingSource}`)
      : null,
    people: peopleLine(
      project.members.map((member) => member.name),
      site,
    ),
    tag: project.researchLine,
    reference: project.code,
  };
}

export function publicationCard(pub: PublicPublicationWithAuthors, lookup: LookupData, site: Site): WorkCard {
  const { kindLabel, venue } = publicationEntry(pub, lookup, site);
  const externalUrl = pub.doi ? `https://doi.org/${pub.doi}` : pub.url;
  return {
    kind: kindLabel,
    date: dateText(pub.publishedAt, "month", site.language),
    title: pub.title,
    href: externalUrl || site.href("/publications"),
    external: Boolean(externalUrl),
    source: venue,
    people: peopleLine(
      pub.authors.map((author) => author.name),
      site,
    ),
    tag: null,
    reference: pub.doi ? `doi:${pub.doi}` : null,
  };
}
