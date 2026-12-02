import { FormArray, FormControl, FormGroup, Validators } from "@angular/forms";
import { localeForm } from "@app/dashboard/forms/locale-form";
import { parseLocalDate, toIsoDate } from "@app/shared/utils/date";
import type {
  AdminPublication,
  AuthorCandidate,
  PublicationAuthorWrite,
  PublicationSubtypeWrite,
  PublicationWrite,
} from "@gmcan/contracts/admin";
import { DoiSchema, LinkSchema, type PublicationKindCode, type ThesisKindCode } from "@gmcan/contracts/public";

import { optionalText, requiredText } from "../forms/text-fields";

/** One byline row. `memberId` is set only while the name is the one picked from a member. */
export function authorRow(name = "", memberId: number | null = null) {
  return new FormGroup({
    name: requiredText(name),
    memberId: new FormControl<number | null>(memberId),
  });
}

export type AuthorRow = ReturnType<typeof authorRow>;

export function publicationForm() {
  return new FormGroup({
    publishedAt: new FormControl<Date | null>(null, Validators.required),
    doi: optionalText(DoiSchema),
    url: optionalText(LinkSchema),
    journalId: new FormControl<number | null>(null),
    issue: new FormControl<number | null>(null, Validators.min(1)),
    eventId: new FormControl<number | null>(null),
    universityId: new FormControl<number | null>(null),
    thesisKindCode: new FormControl<ThesisKindCode | null>(null),
    authors: new FormArray<AuthorRow>([authorRow()], Validators.required),
    researchLineIds: new FormControl<number[]>([], { nonNullable: true }),
    translations: localeForm(() => ({ title: requiredText(), abstract: requiredText() })),
  });
}

type PublicationForm = ReturnType<typeof publicationForm>;
type PublicationFormValue = ReturnType<PublicationForm["getRawValue"]>;

export function requireSubtype(form: PublicationForm, kind: PublicationKindCode): void {
  const { journalId, issue, eventId, universityId, thesisKindCode } = form.controls;
  const required = {
    journal_article: [journalId, issue],
    conference_paper: [eventId],
    thesis: [universityId, thesisKindCode],
  }[kind];
  for (const control of required) control.addValidators(Validators.required);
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

export function loadPublication(
  form: PublicationForm,
  item: AdminPublication,
  candidates: readonly AuthorCandidate[],
): void {
  const { subtype } = item;
  form.controls.authors.clear();
  for (const author of item.authors) {
    form.controls.authors.push(
      author.kind === "registered"
        ? authorRow(candidateName(candidates, author.memberId), author.memberId)
        : authorRow(author.externalName),
    );
  }
  form.patchValue({
    publishedAt: parseLocalDate(item.publishedAt) ?? null,
    doi: item.doi ?? "",
    url: item.url ?? "",
    journalId: subtype.kindCode === "journal_article" ? subtype.journalArticle.journalId : null,
    issue: subtype.kindCode === "journal_article" ? subtype.journalArticle.issue : null,
    eventId: subtype.kindCode === "conference_paper" ? subtype.conferencePaper.eventId : null,
    universityId: subtype.kindCode === "thesis" ? subtype.thesis.universityId : null,
    thesisKindCode: subtype.kindCode === "thesis" ? subtype.thesis.thesisKindCode : null,
    researchLineIds: item.researchLineIds,
    translations: item.translations,
  });
}

/** The required validators guarantee the fields a kind needs. */
function toSubtypeWrite(value: PublicationFormValue, kind: PublicationKindCode): PublicationSubtypeWrite {
  const { journalId, issue, eventId, universityId, thesisKindCode } = value;
  switch (kind) {
    case "journal_article":
      if (journalId === null || issue === null) throw new Error("The article has no journal or issue");
      return { kindCode: kind, journalArticle: { journalId, issue } };
    case "conference_paper":
      if (eventId === null) throw new Error("The paper has no event");
      return { kindCode: kind, conferencePaper: { eventId } };
    case "thesis":
      if (universityId === null || thesisKindCode === null) throw new Error("The thesis has no university or kind");
      return { kindCode: kind, thesis: { universityId, thesisKindCode } };
  }
}

/**
 * A row becomes a member author when the admin picked the member or typed a member's exact name.
 * Any other name is stored as written. The byline starts at order 1.
 */
function toAuthorWrite(
  row: PublicationFormValue["authors"][number],
  index: number,
  candidates: readonly AuthorCandidate[],
): PublicationAuthorWrite {
  const name = row.name.trim();
  const memberId = row.memberId ?? findMember(candidates, (member) => member.name === name)?.memberId ?? null;
  return memberId === null
    ? { kind: "external", externalName: name, authorOrder: index + 1 }
    : { kind: "registered", memberId, authorOrder: index + 1 };
}

export function toPublicationWrite(
  value: PublicationFormValue,
  kind: PublicationKindCode,
  candidates: readonly AuthorCandidate[],
): PublicationWrite {
  if (!value.publishedAt) throw new Error("The publication has no date");
  return {
    publishedAt: toIsoDate(value.publishedAt),
    doi: value.doi.trim() || null,
    url: value.url.trim() || null,
    subtype: toSubtypeWrite(value, kind),
    authors: value.authors.map((row, index) => toAuthorWrite(row, index, candidates)),
    researchLineIds: value.researchLineIds,
    translations: value.translations,
  };
}
