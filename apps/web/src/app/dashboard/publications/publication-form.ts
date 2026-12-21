import { applyEach, applyWhen, min, required, type SchemaPathTree } from "@angular/forms/signals";
import { filled } from "@app/shared/form-rules";
import { dayValue } from "@app/shared/utils/date";
import type {
  AdminPublication,
  AuthorCandidate,
  PublicationAuthorWrite,
  PublicationSubtypeWrite,
  PublicationWrite,
} from "@gmcan/contracts/admin";
import { translationsBy } from "@gmcan/contracts/locale";
import { DoiSchema, LinkSchema, type PublicationKindCode, type ThesisKindCode } from "@gmcan/contracts/public";

import { blankOr, blankToNull, filledList } from "../forms/rules";

/** One byline row. `memberId` is set only while the name is the one picked from a member. */
export interface AuthorRow {
  name: string;
  memberId: number | null;
}

/** Native selects hold text, so the journal, the event, the university and the thesis kind are strings until sent. */
export interface PublicationFields {
  publishedAt: string;
  doi: string;
  url: string;
  journalId: string;
  issue: number | null;
  eventId: string;
  universityId: string;
  thesisKindCode: string;
  authors: AuthorRow[];
  researchLineIds: number[];
  translations: AdminPublication["translations"];
}

export function authorRow(name = "", memberId: number | null = null): AuthorRow {
  return { name, memberId };
}

type RegisteredCandidate = Extract<AuthorCandidate, { kind: "registered" }>;

function findMember(
  candidates: readonly AuthorCandidate[],
  matches: (member: RegisteredCandidate) => boolean,
): RegisteredCandidate | undefined {
  return candidates.find(
    (candidate): candidate is RegisteredCandidate => candidate.kind === "registered" && matches(candidate),
  );
}

function candidateName(candidates: readonly AuthorCandidate[], memberId: number): string {
  return findMember(candidates, (member) => member.memberId === memberId)?.name ?? `Miembro ${memberId}`;
}

/** A new record starts with `mainAuthorId` as its first author, when there is one. */
export function publicationFields(
  item: AdminPublication | null,
  candidates: readonly AuthorCandidate[],
  mainAuthorId: number | null = null,
): PublicationFields {
  const subtype = item?.subtype;
  return {
    publishedAt: item ? dayValue(item.publishedAt) : "",
    doi: item?.doi ?? "",
    url: item?.url ?? "",
    journalId: subtype?.kindCode === "journal_article" ? String(subtype.journalArticle.journalId) : "",
    issue: subtype?.kindCode === "journal_article" ? subtype.journalArticle.issue : null,
    eventId: subtype?.kindCode === "conference_paper" ? String(subtype.conferencePaper.eventId) : "",
    universityId: subtype?.kindCode === "thesis" ? String(subtype.thesis.universityId) : "",
    thesisKindCode: subtype?.kindCode === "thesis" ? subtype.thesis.thesisKindCode : "",
    authors: item
      ? item.authors.map((author) =>
          author.kind === "registered"
            ? authorRow(candidateName(candidates, author.memberId), author.memberId)
            : authorRow(author.externalName),
        )
      : [mainAuthorId === null ? authorRow() : authorRow(candidateName(candidates, mainAuthorId), mainAuthorId)],
    researchLineIds: item?.researchLineIds ?? [],
    translations: item?.translations ?? translationsBy(() => ({ title: "", abstract: "" })),
  };
}

/** Each kind needs its own subtype fields. */
export function publicationRules(kind: () => PublicationKindCode) {
  return (publication: SchemaPathTree<PublicationFields>): void => {
    filled(publication.publishedAt);
    blankOr(publication.doi, DoiSchema);
    blankOr(publication.url, LinkSchema);
    min(publication.issue, 1);
    applyWhen(
      publication,
      () => kind() === "journal_article",
      (article) => {
        filled(article.journalId);
        required(article.issue);
      },
    );
    applyWhen(
      publication,
      () => kind() === "conference_paper",
      (paper) => filled(paper.eventId),
    );
    applyWhen(
      publication,
      () => kind() === "thesis",
      (thesis) => {
        filled(thesis.universityId);
        filled(thesis.thesisKindCode);
      },
    );
    filledList(publication.authors);
    applyEach(publication.authors, (row) => filled(row.name));
    applyEach(publication.translations, (fields) => {
      filled(fields.title);
      filled(fields.abstract);
    });
  };
}

/** `publicationRules` guarantees the fields a kind needs. */
function toSubtypeWrite(value: PublicationFields, kind: PublicationKindCode): PublicationSubtypeWrite {
  switch (kind) {
    case "journal_article":
      return { kindCode: kind, journalArticle: { journalId: Number(value.journalId), issue: value.issue as number } };
    case "conference_paper":
      return { kindCode: kind, conferencePaper: { eventId: Number(value.eventId) } };
    case "thesis":
      return {
        kindCode: kind,
        thesis: { universityId: Number(value.universityId), thesisKindCode: value.thesisKindCode as ThesisKindCode },
      };
  }
}

/**
 * A row becomes a member author when the admin picked the member or typed a member's exact name.
 * Any other name is stored as written. The byline starts at order 1.
 */
function toAuthorWrite(row: AuthorRow, index: number, candidates: readonly AuthorCandidate[]): PublicationAuthorWrite {
  const name = row.name.trim();
  const memberId = row.memberId ?? findMember(candidates, (member) => member.name === name)?.memberId ?? null;
  return memberId === null
    ? { kind: "external", externalName: name, authorOrder: index + 1 }
    : { kind: "registered", memberId, authorOrder: index + 1 };
}

/** Whether the first author of the byline is this member. */
export function hasMainAuthor(
  authors: readonly AuthorRow[],
  memberId: number,
  candidates: readonly AuthorCandidate[],
): boolean {
  const main = authors[0] && toAuthorWrite(authors[0], 0, candidates);
  return main?.kind === "registered" && main.memberId === memberId;
}

export function toPublicationWrite(
  value: PublicationFields,
  kind: PublicationKindCode,
  candidates: readonly AuthorCandidate[],
): PublicationWrite {
  return {
    publishedAt: value.publishedAt,
    doi: blankToNull(value.doi),
    url: blankToNull(value.url),
    subtype: toSubtypeWrite(value, kind),
    authors: value.authors.map((row, index) => toAuthorWrite(row, index, candidates)),
    researchLineIds: value.researchLineIds,
    translations: value.translations,
  };
}
