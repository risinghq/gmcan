import { type PublicationDisplay, publicationLink } from "@app/public/components/publication-display";
import type { WorkCard } from "@app/public/components/work-card.component";
import type { Language } from "@app/shared/models/languages";
import { dateText } from "@app/shared/utils/date";
import type { PublicProject, PublicPublicationWithAuthors } from "@gmcan/contracts/public";

const LISTED_PEOPLE = 5;

type Labels = Pick<Language, "locale" | "homePage">;

function peopleLine(names: string[], labels: Labels): string {
  const listed = names.slice(0, LISTED_PEOPLE).join(", ");
  const hidden = names.length - LISTED_PEOPLE;
  if (hidden <= 0) return listed;
  return `${listed} ${labels.homePage.moreAuthors.replace("{count}", String(hidden))}`;
}

export function projectCard(project: PublicProject, labels: Labels): WorkCard {
  const text = labels.homePage;
  const start = dateText(project.startDate, "MMMM y", labels.locale);

  return {
    key: `project-${project.id}`,
    kind: text.ongoingProject,
    date: `${text.since} ${start}`,
    title: project.title,
    source: `${text.fundedBy} ${project.fundingSource}`,
    people: peopleLine(
      project.members.map((member) => member.name),
      labels,
    ),
    tag: project.researchLine,
    reference: project.code,
    link: { kind: "route", path: "/projects" },
  };
}

export function publicationCard(
  publication: PublicationDisplay<PublicPublicationWithAuthors>,
  labels: Labels,
): WorkCard {
  const url = publicationLink(publication);

  return {
    key: `publication-${publication.id}`,
    kind: publication.kindLabel,
    date: dateText(publication.publishedAt, "MMMM y", labels.locale),
    title: publication.title,
    source: publication.venue,
    people: peopleLine(
      publication.authors.map((author) => author.name),
      labels,
    ),
    tag: null,
    reference: publication.doi ? `doi:${publication.doi}` : null,
    link: url ? { kind: "external", url } : { kind: "route", path: "/publications" },
  };
}
