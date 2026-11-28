import { Languages } from "@app/shared/models/languages";
import { describe, expect, it } from "vitest";

import { homeCounters } from "./counters";

const [es, en] = Languages;

function labels(memberCount: number, journal_article: number, thesis: number, conference_paper: number, language = es) {
  const counts = { journal_article, thesis, conference_paper };
  return homeCounters({ memberCount, publicationCounts: counts }, language).map((c) => `${c.value} ${c.label}`);
}

describe("homeCounters", () => {
  it("names a single item in the singular", () => {
    expect(labels(1, 1, 1, 1)).toEqual([
      "1 investigador o estudiante",
      "1 artículo en revista indexada",
      "1 tesis sustentada",
      "1 ponencia en congreso",
    ]);
    expect(labels(1, 1, 1, 1, en)).toEqual([
      "1 researcher or student",
      "1 paper in an indexed journal",
      "1 thesis defended",
      "1 conference talk",
    ]);
  });

  it("names zero and many in the plural", () => {
    expect(labels(24, 15, 2, 0)).toEqual([
      "24 investigadores y estudiantes",
      "15 artículos en revistas indexadas",
      "2 tesis sustentadas",
      "0 ponencias en congresos",
    ]);
    expect(labels(24, 15, 2, 0, en)).toEqual([
      "24 researchers and students",
      "15 papers in indexed journals",
      "2 theses defended",
      "0 conference talks",
    ]);
  });

  it("links each publication count to its own tab", () => {
    const counts = { journal_article: 1, thesis: 1, conference_paper: 1 };
    const links = homeCounters({ memberCount: 1, publicationCounts: counts }, es).map((c) => [
      c.link,
      c.queryParams?.type,
    ]);
    expect(links).toEqual([
      ["/members", undefined],
      ["/publications", undefined],
      ["/publications", "thesis"],
      ["/publications", "conference_paper"],
    ]);
  });
});
