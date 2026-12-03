import { type PublicationDisplay, publicationLink } from "@app/public/components/publication-display";
import type { WorkCard } from "@app/public/components/work-card.component";
import { dateText } from "@app/shared/utils/date";
import type { PublicProject, PublicPublicationWithAuthors } from "@gmcan/contracts/public";

const LISTED_PEOPLE = 5;

function peopleLine(names: string[]): string {
  const listed = names.slice(0, LISTED_PEOPLE).join(", ");
  const hidden = names.length - LISTED_PEOPLE;
  if (hidden <= 0) return listed;
  return $localize`${listed}:people: y ${hidden}:count: más`;
}

export function projectCard(project: PublicProject, locale: string): WorkCard {
  const start = dateText(project.startDate, "MMMM y", locale);

  return {
    key: `project-${project.id}`,
    kind: $localize`Proyecto en curso`,
    date: $localize`desde ${start}:start:`,
    title: project.title,
    source: $localize`Financiado por ${project.fundingSource}:source:`,
    people: peopleLine(project.members.map((member) => member.name)),
    tag: project.researchLine,
    reference: project.code,
    link: { kind: "route", path: "/projects" },
  };
}

export function publicationCard(
  publication: PublicationDisplay<PublicPublicationWithAuthors>,
  locale: string,
): WorkCard {
  const url = publicationLink(publication);

  return {
    key: `publication-${publication.id}`,
    kind: publication.kindLabel,
    date: dateText(publication.publishedAt, "MMMM y", locale),
    title: publication.title,
    source: publication.venue,
    people: peopleLine(publication.authors.map((author) => author.name)),
    tag: null,
    reference: publication.doi ? `doi:${publication.doi}` : null,
    link: url ? { kind: "external", url } : { kind: "route", path: "/publications" },
  };
}
