import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { inject } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { type ActivatedRouteSnapshot, provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { LookupService } from "@app/shared/services/lookup.service";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import type { GlobalSearchResults } from "@gmcan/contracts/public";
import { PublicSearchApi } from "@gmcan/contracts/routes";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SearchPageService } from "./data";
import SearchPage from "./search.page";

type Publication = GlobalSearchResults["publications"][number];

function publication(id: number, title: string, doi: string | null): Publication {
  return {
    id,
    title,
    asset: null,
    abstract: "",
    doi,
    url: null,
    publishedAt: "2021-05-01",
    kindCode: "journal_article",
    subtype: { kindCode: "journal_article", journalArticle: { journalId: 1, issue: 62 } },
    researchLineIds: [],
    authors: [
      { kind: "external", authorOrder: 1, name: "Ana Torres" },
      { kind: "external", authorOrder: 2, name: "Justo Rojas" },
    ],
  } as Publication;
}

const RESULTS: GlobalSearchResults = {
  publications: [
    publication(1, "Grafeno dopado con boro", "10.1000/grafeno"),
    publication(2, "Propiedades del GRAFENO bicapa", null),
  ],
  projects: [
    {
      id: 7,
      title: "Nanoestructuras de grafeno",
      code: "B20130811",
      fundedAmountMinor: 0,
      description: "",
      statusCode: "active",
      startDate: "2020-03-01",
      endDate: null,
      researchLineId: 1,
      currencyCode: "pen",
      fundingSourceCode: "vrip",
      researchLine: "Nanociencia",
      fundingSource: "VRIP",
      members: [{ memberId: 3, memberSlug: "justo-rojas", name: "J. Rojas Tapia", photoUrl: null }],
    },
  ],
  members: [
    {
      id: 3,
      slug: "rosa-grafeno",
      firstName: "Rosa",
      lastName: "Grafeno",
      maternalName: null,
      bio: "",
      photoUrl: null,
      roleCode: "researcher",
      memberTypeCode: "researcher",
      prefixCode: null,
      former: false,
    },
  ],
  news: [
    {
      id: 9,
      slug: "grafeno-coronavirus",
      title: "Cómo puede ayudar el grafeno",
      publishedAt: "2020-12-29",
      asset: null,
      newsKindCode: "research",
      statusCode: "published",
      authorName: "Justo Rojas Tapia",
    },
  ],
};

const clean = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();

describe("SearchPage", () => {
  let harness: RouterTestingHarness;
  const search = vi.fn((_q: string) => RESULTS);

  beforeEach(async () => {
    search.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [
            {
              path: "search",
              component: SearchPage,
              resolve: {
                search: (route: ActivatedRouteSnapshot) =>
                  inject(SearchPageService).load(route.queryParamMap.get("q") ?? ""),
              },
              runGuardsAndResolvers: "paramsOrQueryParamsChange",
            },
          ],
          withComponentInputBinding(),
        ),
        provideFakeApi(answer(PublicSearchApi.endpoints.get, ({ query }) => search(query?.q ?? ""))),
      ],
    });
    const lookup = TestBed.inject(LookupService);
    vi.spyOn(lookup, "publicationKinds").mockReturnValue([{ code: "journal_article", name: "Artículo" }] as never);
    vi.spyOn(lookup, "journals").mockReturnValue([{ id: 1, name: "Momento" }] as never);
    vi.spyOn(lookup, "memberTypes").mockReturnValue([
      { code: "researcher", name: "Investigadores", nameSingular: "Investigador" },
    ] as never);
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const texts = (selector: string) => [...page().querySelectorAll(selector)].map(clean);
  const link = (title: string) =>
    [...page().querySelectorAll<HTMLAnchorElement>("app-search-hit h2 a")].find((a) => clean(a) === title)!;

  it("counts the hits for the query and tabs each group that has any", async () => {
    await harness.navigateByUrl("/search?q=grafeno");

    expect(search).toHaveBeenCalledWith("grafeno");
    expect(clean(page().querySelector("[role=status]"))).toBe("5 resultados para «grafeno»");
    expect(texts("app-tab-links a")).toEqual([
      "Todo (5)",
      "Publicaciones (2)",
      "Proyectos (1)",
      "Miembros (1)",
      "Noticias (1)",
    ]);
    expect(texts("app-search-hit .meta")).toEqual([
      "Artículo · 2021 · Momento Vol. 62",
      "Artículo · 2021 · Momento Vol. 62",
      "Proyecto en curso · B20130811 · desde 2020",
      "Miembro · Investigador",
      "Noticia · 29 dic 2020",
    ]);
    expect(texts("app-search-hit .sub")).toEqual([
      "Ana Torres, Justo Rojas",
      "Ana Torres, Justo Rojas",
      "Nanociencia · J. Rojas Tapia",
      "Por Justo Rojas Tapia",
    ]);
  });

  it("marks the query in each title whatever its case", async () => {
    await harness.navigateByUrl("/search?q=grafeno");

    expect(texts("mark")).toEqual(["Grafeno", "GRAFENO", "grafeno", "Grafeno", "grafeno"]);

    await harness.navigateByUrl("/search?q=afe&type=projects");
    expect(texts("app-search-hit h2")).toEqual(["Nanoestructuras de grafeno"]);
  });

  it("shows only the chosen group", async () => {
    await harness.navigateByUrl("/search?q=grafeno&type=projects");

    expect(texts("app-search-hit h2")).toEqual(["Nanoestructuras de grafeno"]);
    expect(clean(page().querySelector("app-tab-links [aria-current]"))).toBe("Proyectos (1)");
  });

  it("links each hit to where it lives", async () => {
    await harness.navigateByUrl("/search?q=grafeno");

    expect(link("Grafeno dopado con boro").href).toBe("https://doi.org/10.1000/grafeno");
    expect(link("Grafeno dopado con boro").target).toBe("_blank");
    expect(link("Propiedades del GRAFENO bicapa").getAttribute("href")).toBe(
      "/publications?type=journal_article&q=Propiedades%20del%20GRAFENO%20bicapa",
    );
    expect(link("Nanoestructuras de grafeno").getAttribute("href")).toBe("/projects?q=B20130811");
    expect(link("Rosa Grafeno").getAttribute("href")).toBe("/members/rosa-grafeno");
    expect(link("Cómo puede ayudar el grafeno").getAttribute("href")).toBe("/news/grafeno-coronavirus");
  });

  it("pages a long list of hits and starts another tab from its first page", async () => {
    search.mockReturnValueOnce({
      ...RESULTS,
      publications: Array.from({ length: 12 }, (_, index) => publication(index + 1, `Grafeno ${index + 1}`, null)),
    });
    await harness.navigateByUrl("/search?q=grafeno&type=publications&page=2");

    expect(texts("app-search-hit h2")).toEqual(["Grafeno 11", "Grafeno 12"]);
    expect(texts("app-pagination [aria-current]")).toEqual(["2"]);
    expect(page().querySelector("app-tab-links a")?.getAttribute("href")).toBe("/search?q=grafeno");
  });

  it("asks nothing of the API without a query", async () => {
    await harness.navigateByUrl("/search");

    expect(search).not.toHaveBeenCalled();
    expect(page().querySelector("[role=status]")).toBeNull();
    expect(page().querySelector("app-search-hit")).toBeNull();
  });

  it("searches the typed query and drops the group filter", async () => {
    await harness.navigateByUrl("/search?q=silicio&type=news");
    const input = page().querySelector<HTMLInputElement>("#search-query")!;
    input.value = "  grafeno ";
    page().querySelector("form")!.dispatchEvent(new Event("submit"));
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe("/search?q=grafeno");
  });
});
