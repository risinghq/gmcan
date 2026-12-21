import { inject } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { type ActivatedRouteSnapshot, provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { LookupService } from "@app/shared/services/lookup.service";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import type { PublicNewsListItem, PublicNewsListQueryInput, PublicNewsListResponse } from "@gmcan/contracts/public";
import { PublicNewsApi } from "@gmcan/contracts/routes";
import { beforeEach, describe, expect, it } from "vitest";

import { NewsListingService } from "./data";
import NewsPage from "./news.page";
import { readNewsQuery } from "./query";

const KINDS = { research: "Investigación", event: "Eventos", general: "General" } as const;

function item(id: number, newsKindCode: keyof typeof KINDS): PublicNewsListItem {
  return {
    id,
    slug: `noticia-${id}`,
    title: `Noticia ${id}`,
    summary: `Resumen ${id}`,
    publishedAt: `2024-06-${String(id).padStart(2, "0")}`,
    asset: null,
    authorId: 1,
    authorSlug: "justo-rojas",
    newsKindCode,
    authorName: "Justo Rojas",
    authorPhotoUrl: null,
    newsKindName: KINDS[newsKindCode],
  };
}

let news: PublicNewsListItem[];
const requests: PublicNewsListQueryInput[] = [];

function listNews(query: PublicNewsListQueryInput = {}) {
  requests.push(query);
  const page = Number(query.page ?? 1);
  const size = Number(query.pageSize ?? 10);
  const kept = news.filter(
    (entry) =>
      (!query.newsKindCode || entry.newsKindCode === query.newsKindCode) &&
      (!query.year || entry.publishedAt.startsWith(query.year)),
  );
  const counts = { general: 0, research: 0, event: 0 };
  for (const entry of news) counts[entry.newsKindCode] += 1;
  const response: PublicNewsListResponse = {
    items: kept.slice((page - 1) * size, page * size),
    total: kept.length,
    counts,
    years: [...new Set(news.map((entry) => entry.publishedAt.slice(0, 4)))].toSorted().toReversed(),
    page,
    pageSize: size,
  };
  return response;
}

const url = () => TestBed.inject(Router).url;

describe("NewsPage", () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    news = [item(11, "research"), item(3, "event"), item(2, "research")];
    requests.length = 0;
    TestBed.configureTestingModule({
      providers: [
        provideFakeApi(answer(PublicNewsApi.endpoints.list, ({ query }) => listNews(query))),
        {
          provide: LookupService,
          useValue: { newsKinds: () => Object.entries(KINDS).map(([code, name]) => ({ code, name })) },
        },
        provideRouter(
          [
            {
              path: "news",
              component: NewsPage,
              resolve: {
                news: (route: ActivatedRouteSnapshot) =>
                  inject(NewsListingService).load(readNewsQuery(route.queryParamMap)),
              },
              runGuardsAndResolvers: "paramsOrQueryParamsChange",
            },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((element) => element.textContent?.replace(/\s+/g, " ").trim());

  it("lists every kind with its count and the newest news first", async () => {
    await harness.navigateByUrl("/news");

    expect(texts("app-news-kind-chips a")).toEqual(["Todas 3", "Investigación 2", "Eventos 1"]);
    expect(texts("app-news-kind-chips a[aria-current]")).toEqual(["Todas 3"]);
    expect(texts("app-news-entry .meta")[0]).toBe("Investigación · 11 jun 2024 · Justo Rojas");
    expect(texts("app-news-entry h2")).toEqual(["Noticia 11", "Noticia 3", "Noticia 2"]);
    expect(page().querySelector("app-news-entry h2 a")?.getAttribute("href")).toBe("/news/noticia-11");
    expect(requests.at(-1)).toMatchObject({ sortBy: "publishedAt", sortOrder: "desc", page: 1 });
    expect(page().querySelector("app-pagination")).toBeNull();
  });

  it("filters by kind through its chip", async () => {
    await harness.navigateByUrl("/news");

    (page().querySelectorAll<HTMLElement>("app-news-kind-chips a")[2] as HTMLElement).click();
    await harness.fixture.whenStable();

    expect(url()).toBe("/news?kind=event");
    expect(requests.at(-1)).toMatchObject({ newsKindCode: "event", page: 1 });
    expect(texts("app-news-kind-chips a[aria-current]")).toEqual(["Eventos 1"]);
    expect(texts("app-news-entry h2")).toEqual(["Noticia 3"]);
  });

  it("filters by the year chosen, from the first page, and keeps the kind", async () => {
    news = [item(3, "event"), { ...item(2, "event"), publishedAt: "2022-01-05" }];
    await harness.navigateByUrl("/news?kind=event&page=2");

    const year = page().querySelector<HTMLSelectElement>("app-news-filters select")!;
    expect(texts("app-news-filters option")).toEqual(["Todos", "2024", "2022"]);
    year.value = "2022";
    year.dispatchEvent(new Event("change"));
    await harness.fixture.whenStable();

    expect(url()).toBe("/news?kind=event&year=2022");
    expect(texts("app-news-entry h2")).toEqual(["Noticia 2"]);
  });

  it("pages through the list ten at a time", async () => {
    news = Array.from({ length: 12 }, (_, index) => item(index + 1, "general"));
    await harness.navigateByUrl("/news");
    expect(texts("app-news-entry h2")).toHaveLength(10);

    page().querySelector<HTMLElement>("app-pagination a[aria-label='Página siguiente']")?.click();
    await harness.fixture.whenStable();

    expect(url()).toBe("/news?page=2");
    expect(texts("app-news-entry h2")).toEqual(["Noticia 11", "Noticia 12"]);
  });

  it("ignores an unknown kind and says so when nothing is published", async () => {
    news = [];
    await harness.navigateByUrl("/news?kind=rumor&page=x");

    expect(requests.at(-1)).toMatchObject({ newsKindCode: undefined, page: 1 });
    expect(texts("app-news-kind-chips a")).toEqual(["Todas 0"]);
    expect(page().querySelector("app-news-entry")).toBeNull();
    expect(page().querySelector(".empty")).not.toBeNull();
  });
});
