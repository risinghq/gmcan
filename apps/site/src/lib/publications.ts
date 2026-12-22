import type { LookupData, PublicPublicationWithAuthors, ResearchPublication } from "@gmcan/contracts/public";

import { capitalized, dateText } from "./date";
import type { Site } from "./language";

function named(items: readonly { id: number; name: string }[]): Map<number, string> {
  return new Map(items.map((item) => [item.id, item.name]));
}

function venueOf({ subtype }: Pick<PublicPublicationWithAuthors, "subtype">, lookup: LookupData) {
  if (subtype.kindCode === "journal_article") {
    const { journalId, issue } = subtype.journalArticle;
    const journal = named(lookup.journals).get(journalId);
    return { venue: journal ? `${journal} Vol. ${issue}` : null, place: null };
  }
  if (subtype.kindCode === "thesis") {
    const { universityId } = subtype.thesis;
    return { venue: named(lookup.universities).get(universityId ?? 0) ?? null, place: null };
  }
  const event = lookup.events.find(({ id }) => id === subtype.conferencePaper.eventId);
  return { venue: event?.name ?? null, place: event ? `${event.city}, ${event.country}` : null };
}

/** The kind's name, or the degree when it is a thesis. */
function kindLabelOf(
  { kindCode, subtype }: Pick<PublicPublicationWithAuthors, "kindCode" | "subtype">,
  lookup: LookupData,
): string {
  const degree = subtype.kindCode === "thesis" ? subtype.thesis.thesisKindCode : null;
  const kind =
    lookup.thesisKinds.find(({ code }) => code === degree) ??
    lookup.publicationKinds.find(({ code }) => code === kindCode);
  return kind?.name ?? "";
}

/** What every listing returns; search leaves the record's own dates out. */
type ListedPublication = Omit<PublicPublicationWithAuthors, "createdAt" | "updatedAt">;

/** A publication with the labels its entry shows in place of lookup ids. */
export function publicationEntry(pub: ListedPublication, lookup: LookupData, { language }: Site) {
  const lines = named(lookup.researchLines);
  return {
    ...pub,
    ...venueOf(pub, lookup),
    kindLabel: kindLabelOf(pub, lookup),
    date: capitalized(dateText(pub.publishedAt, "month", language)),
    lines: pub.researchLineIds.flatMap((id) => lines.get(id) ?? []),
    pdf: pub.kindCode === "conference_paper" ? null : pub.asset,
  };
}

export type PublicationEntry = ReturnType<typeof publicationEntry>;

/** The year and venue under a publication's title in a short list. */
export function publicationMeta(pub: ResearchPublication, lookup: LookupData): string {
  return [pub.publishedAt.slice(0, 4), venueOf(pub, lookup).venue].filter(Boolean).join(" · ");
}
