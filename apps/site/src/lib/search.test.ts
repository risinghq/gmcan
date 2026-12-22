import { expect, test } from "bun:test";

import type { GlobalSearchResults, LookupData } from "@gmcan/contracts/public";

import { siteFor } from "./language";
import { searchHits } from "./search";

const LOOKUP = {
  journals: [{ id: 1, name: "Physical Review" }],
  publicationKinds: [{ code: "journal_article", name: "Artículo" }],
  thesisKinds: [],
  researchLines: [],
  universities: [],
  events: [],
  memberTypes: [{ code: "researcher", nameSingular: "Investigador" }],
  prefixes: [{ code: "dr", label: "Dr." }],
} as unknown as LookupData;

const ARTICLE = {
  id: 1,
  title: "Grafeno & boro",
  asset: null,
  doi: null,
  url: null,
  publishedAt: "2021-01-01",
  kindCode: "journal_article",
  subtype: { kindCode: "journal_article", journalArticle: { journalId: 1, issue: 62 } },
  researchLineIds: [],
  authors: [{ name: "Ana Torres" }, { name: "Justo Rojas" }],
};
const PROJECT = {
  title: "Nanoestructuras",
  code: "B20130811",
  startDate: "2020-03-01",
  endDate: null,
  researchLine: "Nanociencia",
  members: [{ name: "J. Rojas" }],
};
const RESULTS = {
  publications: [ARTICLE, { ...ARTICLE, doi: "10.1000/grafeno" }],
  projects: [PROJECT, { ...PROJECT, endDate: "2022-03-01" }],
  members: [
    {
      slug: "rosa-diaz",
      firstName: "Rosa",
      lastName: "Díaz",
      maternalName: null,
      prefixCode: "dr",
      memberTypeCode: "researcher",
    },
  ],
  news: [{ slug: "premio", title: "Premio", publishedAt: "2024-06-12", authorName: "Ana Torres" }],
} as unknown as GlobalSearchResults;

test("describes each result in the order of the groups", () => {
  const hits = searchHits(RESULTS, LOOKUP, siteFor("es"));
  expect(hits.map(({ type, meta, sub }) => [type, meta, sub])).toEqual([
    ["Artículo", "2021 · Physical Review Vol. 62", "Ana Torres, Justo Rojas"],
    ["Artículo", "2021 · Physical Review Vol. 62", "Ana Torres, Justo Rojas"],
    ["Proyecto en curso", "B20130811 · desde 2020", "Nanociencia · J. Rojas"],
    ["Proyecto concluido", "B20130811 · 2020 – 2022", "Nanociencia · J. Rojas"],
    ["Miembro", "Investigador", ""],
    ["Noticia", "12 jun 2024", "Por Ana Torres"],
  ]);
});

test("links to the source, or to the page that lists the result", () => {
  const hits = searchHits(RESULTS, LOOKUP, siteFor("en"));
  expect(hits.map(({ link, external }) => [link, external])).toEqual([
    ["/en/publications?type=journal_article&q=Grafeno+%26+boro", false],
    ["https://doi.org/10.1000/grafeno", true],
    ["/en/projects?q=B20130811", false],
    ["/en/projects?status=finished&q=B20130811", false],
    ["/en/members/rosa-diaz", false],
    ["/en/news/premio", false],
  ]);
});

test("keeps the PDF of a publication whose title links to its DOI", () => {
  const asset = { inline: "/api/assets/7", download: "/api/assets/7/download" };
  const publications = [{ ...ARTICLE, doi: "10.1000/grafeno", asset }];
  const [hit] = searchHits({ ...RESULTS, publications } as unknown as GlobalSearchResults, LOOKUP, siteFor("es"));
  expect(hit).toMatchObject({ link: "https://doi.org/10.1000/grafeno", pdf: asset });
});
