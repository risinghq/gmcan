import { describe, expect, it } from "vitest";

import { readQuery, selectPublications } from "./query";

type Kind = "journal_article" | "thesis" | "conference_paper";

function pub(id: number, year: number, kindCode: Kind = "journal_article", extra: object = {}) {
  return { id, title: `Paper ${id}`, publishedAt: `${year}-05-01`, kindCode, researchLineIds: [], ...extra };
}

describe("readQuery", () => {
  it("falls back to articles, page one and no filters for unknown values", () => {
    expect(readQuery({ type: "poster", line: "x", year: "last", page: "-2", q: "  " })).toEqual({
      type: "journal_article",
      q: "",
      line: null,
      year: null,
      page: 1,
    });
  });

  it("keeps valid values", () => {
    expect(readQuery({ type: "thesis", line: "3", year: "older", page: "2", q: " grafeno " })).toEqual({
      type: "thesis",
      q: "grafeno",
      line: 3,
      year: "older",
      page: 2,
    });
  });
});

describe("selectPublications", () => {
  const all = [
    pub(1, 2024, "journal_article", { title: "Nanoaleaciones de oro" }),
    pub(2, 2023, "journal_article", { authors: [{ name: "Rosa Cuba Supanta" }], researchLineIds: [4] }),
    pub(3, 2022),
    pub(4, 2021),
    pub(5, 2020),
    pub(6, 2019, "journal_article", { researchLineIds: [4] }),
    pub(7, 2018),
    pub(8, 2024, "thesis"),
  ];
  const query = readQuery({});
  const found = (q: string) => selectPublications(all, readQuery({ q })).items.map((p) => p.id);

  it("counts each kind over the whole list", () => {
    expect(selectPublications(all, query).counts).toEqual({ journal_article: 7, thesis: 1, conference_paper: 0 });
  });

  it("offers the five latest years of the kind and an older chip", () => {
    expect(selectPublications(all, query).years).toEqual(["2024", "2023", "2022", "2021", "2020", "older"]);
    expect(selectPublications(all, readQuery({ year: "older" })).items.map((p) => p.id)).toEqual([6, 7]);
  });

  it("matches title or author without regard to accents or case", () => {
    expect(found("NANOALEACIÓNES")).toEqual([1]);
    expect(found("cuba supanta")).toEqual([2]);
  });

  it("filters by research line", () => {
    expect(selectPublications(all, readQuery({ line: "4" })).items.map((p) => p.id)).toEqual([2, 6]);
  });

  it("pages five at a time and clamps a page past the end", () => {
    const second = selectPublications(all, readQuery({ page: "9" }));
    expect([second.page, second.pages, second.first, second.last, second.total]).toEqual([2, 2, 6, 7, 7]);
    expect(second.items.map((p) => p.id)).toEqual([6, 7]);
  });

  it("reports no range when nothing matches", () => {
    const none = selectPublications(all, readQuery({ q: "zzz" }));
    expect([none.total, none.first, none.last, none.pages]).toEqual([0, 0, 0, 1]);
  });
});
