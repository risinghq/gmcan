import type { AdminPublication, AuthorCandidate } from "@gmcan/contracts/admin";
import { describe, expect, it } from "vitest";

import { authorRow, loadPublication, publicationForm, toPublicationWrite } from "./publication-form";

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

describe("publication form", () => {
  it("writes back the publication it loaded", () => {
    const form = publicationForm();
    loadPublication(form, article, candidates);

    expect(form.controls.authors.getRawValue()).toEqual([
      { name: "Luis Pérez", memberId: 7 },
      { name: "Ana Ruiz", memberId: null },
    ]);
    expect(toPublicationWrite(form.getRawValue(), "journal_article", candidates)).toEqual({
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
    const form = publicationForm();
    loadPublication(form, article, candidates);
    form.controls.authors.push(authorRow(" Rosa Quispe "));
    form.controls.authors.push(authorRow("Rosa"));

    const { authors } = toPublicationWrite(form.getRawValue(), "journal_article", candidates);

    expect(authors.slice(2)).toEqual([
      { kind: "registered", memberId: 9, authorOrder: 3 },
      { kind: "external", externalName: "Rosa", authorOrder: 4 },
    ]);
  });
});
