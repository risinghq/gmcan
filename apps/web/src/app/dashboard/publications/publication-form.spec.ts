import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { form } from "@angular/forms/signals";
import type { AdminPublication, AuthorCandidate } from "@gmcan/contracts/admin";
import type { PublicationKindCode } from "@gmcan/contracts/public";
import { describe, expect, it } from "vitest";

import { authorRow, publicationFields, publicationRules, toPublicationWrite } from "./publication-form";

const candidates: AuthorCandidate[] = [
  { kind: "registered", memberId: 7, name: "Luis Pérez", photoUrl: null },
  { kind: "registered", memberId: 9, name: "Rosa Quispe", photoUrl: null },
  { kind: "external", name: "Ana Ruiz" },
];

const article: AdminPublication = {
  id: 3,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  asset: null,
  doi: "10.1016/j.jmmm.2018.08.072",
  url: null,
  publishedAt: "2024-05-10",
  subtype: { kindCode: "journal_article", journalArticle: { journalId: 4, issue: 12 } },
  authors: [
    { kind: "registered", memberId: 7, authorOrder: 1 },
    { kind: "external", externalName: "Ana Ruiz", authorOrder: 2 },
  ],
  researchLineIds: [1],
  translations: {
    es: { title: "Imanes", abstract: "Resumen" },
    en: { title: "Magnets", abstract: "Abstract" },
  },
};

function publicationForm(item: AdminPublication | null, kind: PublicationKindCode) {
  return TestBed.runInInjectionContext(() =>
    form(
      signal(publicationFields(item, candidates)),
      publicationRules(() => kind),
    ),
  );
}

describe("publication form", () => {
  it("writes back the publication it loaded", () => {
    const fields = publicationForm(article, "journal_article");

    expect(fields().valid()).toBe(true);
    expect(fields.authors().value()).toMatchObject([
      { name: "Luis Pérez", memberId: 7 },
      { name: "Ana Ruiz", memberId: null },
    ]);
    expect(toPublicationWrite(fields().value(), "journal_article", candidates)).toEqual({
      publishedAt: article.publishedAt,
      doi: article.doi,
      url: null,
      subtype: article.subtype,
      authors: article.authors,
      researchLineIds: article.researchLineIds,
      translations: article.translations,
    });
  });

  it("links a typed name to the member with that exact name", () => {
    const value = publicationFields(article, candidates);
    value.authors.push(authorRow(" Rosa Quispe "), authorRow("Rosa"));

    const { authors } = toPublicationWrite(value, "journal_article", candidates);

    expect(authors.slice(2)).toEqual([
      { kind: "registered", memberId: 9, authorOrder: 3 },
      { kind: "external", externalName: "Rosa", authorOrder: 4 },
    ]);
  });

  it("asks each kind only for its own subtype fields", () => {
    const journalArticle = publicationForm(null, "journal_article");
    const thesis = publicationForm(null, "thesis");

    expect(journalArticle.journalId().valid()).toBe(false);
    expect(journalArticle.universityId().valid()).toBe(true);
    expect(thesis.universityId().valid()).toBe(false);
    expect(thesis.journalId().valid()).toBe(true);
  });

  it("refuses a malformed DOI, a blank author and an empty byline", () => {
    const fields = publicationForm(article, "journal_article");

    fields.doi().value.set("not a doi");
    expect(fields.doi().valid()).toBe(false);

    fields.authors().value.set([authorRow("  ")]);
    expect(fields.authors().valid()).toBe(false);

    fields.authors().value.set([]);
    expect(fields.authors().valid()).toBe(false);
  });
});
