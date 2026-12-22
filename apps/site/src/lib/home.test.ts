import type { LookupData, PublicProject, PublicPublicationWithAuthors } from "@gmcan/contracts/public";
import { expect, test } from "bun:test";

import { homeCounters, peopleLine, projectCard, publicationCard } from "./home";
import { siteFor } from "./language";

const spanish = siteFor("es");
const english = siteFor("en");

const lookup = {
  journals: [{ id: 1, name: "Physical Review B" }],
  countries: [],
  cities: [],
  institutions: [],
  thesisKinds: [],
  publicationKinds: [],
  researchLines: [],
} as unknown as LookupData;

const article = {
  title: "Grafeno",
  doi: null,
  url: null,
  publishedAt: "2024-03-10",
  authors: [{ name: "Ana" }],
  researchLineIds: [],
  subtype: { kindCode: "journal_article", journalArticle: { journalId: 1, issue: null } },
} as unknown as PublicPublicationWithAuthors;

const project = {
  title: "Nanotubos",
  startDate: "2025-02-01",
  fundingSource: null,
  members: [{ name: "Ana" }],
  researchLine: "Materiales 2D",
  code: "B25",
} as unknown as PublicProject;

test("a counter of one reads in the singular", () => {
  const counts = { memberCount: 1, publicationCounts: { journal_article: 2, thesis: 1, conference_paper: 0 } };
  expect(homeCounters(counts, spanish).map(({ value, label }) => `${value} ${label}`)).toEqual([
    "1 investigador o estudiante",
    "2 artículos en revistas indexadas",
    "1 tesis sustentada",
    "0 ponencias en congresos",
  ]);
});

test("a long list of people ends with how many are left out", () => {
  const names = ["A", "B", "C", "D", "E", "F", "G"];
  expect(peopleLine(names.slice(0, 5), spanish)).toBe("A, B, C, D, E");
  expect(peopleLine(names, spanish)).toBe("A, B, C, D, E y 2 más");
  expect(peopleLine(names, english)).toBe("A, B, C, D, E and 2 more");
});

test("a publication links to its DOI, then its own page, then our list", () => {
  const linkOf = (changes: Partial<PublicPublicationWithAuthors>) => {
    const { href, external, reference } = publicationCard({ ...article, ...changes }, lookup, english);
    return { href, external, reference };
  };
  expect(linkOf({ doi: "10.1/x", url: "https://example.org" })).toEqual({
    href: "https://doi.org/10.1/x",
    external: true,
    reference: "doi:10.1/x",
  });
  expect(linkOf({ url: "https://example.org" })).toEqual({
    href: "https://example.org",
    external: true,
    reference: null,
  });
  expect(linkOf({})).toEqual({ href: "/en/publications", external: false, reference: null });
});

test("a project names its funder only when it has one", () => {
  expect(projectCard(project, spanish).source).toBeNull();
  expect(projectCard({ ...project, fundingSource: "VRIP" }, spanish).source).toBe("Financiado por VRIP");
});
