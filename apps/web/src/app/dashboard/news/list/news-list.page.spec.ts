import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { LookupService } from "@app/shared/services/lookup.service";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import { type AdminNewsListItem, type AdminNewsListQuery, AdminNewsListQuerySchema } from "@gmcan/contracts/admin";
import type { LookupData } from "@gmcan/contracts/public";
import { AdminNewsApi, PublicLookupApi } from "@gmcan/contracts/routes";
import { beforeEach, describe, expect, it } from "vitest";

import NewsListPage from "./news-list.page";

const TOTAL = 45;

function news(id: number): AdminNewsListItem {
  return {
    id,
    title: `Noticia ${id}`,
    publishedAt: "2026-03-01",
    statusCode: "published",
    authorId: 1,
    newsKindCode: "event",
    categoryName: "Eventos",
    authorName: "Justo Rojas",
    authorPhotoUrl: null,
  };
}

const lookup = {
  newsKinds: [
    { code: "general", name: "General" },
    { code: "event", name: "Eventos" },
  ],
} as LookupData;

const url = () => TestBed.inject(Router).url;

describe("NewsListPage", () => {
  let harness: RouterTestingHarness;
  let queries: AdminNewsListQuery[];

  beforeEach(async () => {
    queries = [];
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: "dashboard/news", component: NewsListPage }]),
        provideFakeApi(
          answer(PublicLookupApi.endpoints.get, () => lookup),
          answer(AdminNewsApi.endpoints.list, (request) => {
            const query = AdminNewsListQuerySchema.parse(request.query);
            queries.push(query);
            const first = (query.page - 1) * query.pageSize + 1;
            const ids = Array.from({ length: Math.min(query.pageSize, TOTAL - first + 1) }, (_, i) => first + i);
            return { items: ids.map(news), total: TOTAL, years: ["2026"], page: query.page, pageSize: query.pageSize };
          }),
        ),
      ],
    });
    await TestBed.inject(LookupService).load();
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((element) => element.textContent?.trim());
  const lastQuery = () => queries.at(-1)!;
  const settle = () => harness.fixture.whenStable();

  it("shows the server's page of news and offers the lookup's categories", async () => {
    await harness.navigateByUrl("/dashboard/news?page=3");

    expect(lastQuery()).toMatchObject({ page: 3, sortBy: "publishedAt", sortOrder: "desc" });
    expect(texts("td .row-action")).toEqual(["Noticia 41", "Noticia 42", "Noticia 43", "Noticia 44", "Noticia 45"]);
    expect(texts("select[aria-label='Filtrar por categoría'] option")).toEqual([
      "Todas las categorías",
      "General",
      "Eventos",
    ]);
  });

  it("moves to another page through the pagination link", async () => {
    await harness.navigateByUrl("/dashboard/news");

    [...page().querySelectorAll<HTMLAnchorElement>("app-pagination a")]
      .find((link) => link.textContent === "2")!
      .click();
    await settle();

    expect(url()).toBe("/dashboard/news?page=2");
    expect(lastQuery().page).toBe(2);
    expect(texts("td .row-action")[0]).toBe("Noticia 21");
  });

  it("asks the server for a column's order and returns to the first page", async () => {
    await harness.navigateByUrl("/dashboard/news?page=2");
    const title = page().querySelector<HTMLButtonElement>("th[appSortHeader='title'] button")!;

    title.click();
    await settle();
    expect(url()).toBe("/dashboard/news");
    expect(lastQuery()).toMatchObject({ page: 1, sortBy: "title", sortOrder: "asc" });

    title.click();
    await settle();
    expect(lastQuery()).toMatchObject({ sortBy: "title", sortOrder: "desc" });

    title.click();
    await settle();
    expect(lastQuery()).toMatchObject({ sortBy: "publishedAt", sortOrder: "desc" });
  });

  it("filters by status from the first page", async () => {
    await harness.navigateByUrl("/dashboard/news?page=2");
    const status = page().querySelector<HTMLSelectElement>("select[aria-label='Filtrar por estado']")!;

    status.value = "draft";
    status.dispatchEvent(new Event("change"));
    await settle();

    expect(url()).toBe("/dashboard/news");
    expect(lastQuery()).toMatchObject({ page: 1, statusCode: "draft" });
  });
});
