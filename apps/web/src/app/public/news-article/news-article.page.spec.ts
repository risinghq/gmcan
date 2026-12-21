import { inject } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { type ActivatedRouteSnapshot, provideRouter, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { slugParam } from "@app/public/slug-param";
import { SeoService } from "@app/shared/services/seo.service";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import type { PublicNewsDetail, PublicNewsListItem } from "@gmcan/contracts/public";
import { PublicNewsApi } from "@gmcan/contracts/routes";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NewsArticleService } from "./data";
import NewsArticlePage from "./news-article.page";

function listItem(id: number): PublicNewsListItem {
  return {
    id,
    slug: `noticia-${id}`,
    title: `Noticia ${id}`,
    summary: "",
    publishedAt: `2024-06-${String(20 - id).padStart(2, "0")}`,
    asset: null,
    authorId: 1,
    authorSlug: "justo-rojas",
    newsKindCode: "research",
    authorName: "Justo Rojas",
    authorPhotoUrl: null,
    newsKindName: "Investigación",
  };
}

const article: PublicNewsDetail = {
  ...listItem(2),
  title: "Introducción a DL_POLY",
  summary: "Una charla sobre dinámica molecular.",
  newsKindCode: "event",
  newsKindName: "Eventos",
  asset: "/assets/news-dlpoly.webp",
  body: "<p>Cuerpo de la noticia</p>",
  statusCode: "published",
  createdAt: null,
  updatedAt: null,
};

describe("NewsArticlePage", () => {
  let harness: RouterTestingHarness;
  const structuredData = vi.fn();

  beforeEach(async () => {
    structuredData.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRuntimeConfig(),
        provideRouter(
          [
            {
              path: "news/:slug",
              component: NewsArticlePage,
              resolve: { news: (route: ActivatedRouteSnapshot) => inject(NewsArticleService).load(slugParam(route)) },
            },
          ],
          withComponentInputBinding(),
        ),
        provideFakeApi(
          answer(PublicNewsApi.endpoints.get, () => article),
          answer(PublicNewsApi.endpoints.list, () => ({
            items: [1, 2, 3, 4].map(listItem),
            total: 6,
            counts: { general: 2, research: 2, event: 2 },
            years: [],
            page: 1,
            pageSize: 4,
          })),
        ),
        {
          provide: SeoService,
          useValue: { setDescription: vi.fn(), setImage: vi.fn(), setStructuredData: structuredData },
        },
      ],
    });
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl("/news/noticia-2");
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => page().querySelector(selector)?.textContent?.replace(/\s+/g, " ").trim();
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((element) => element.textContent?.replace(/\s+/g, " ").trim());

  it("leads back to the news list and shows kind, long date, title and author", () => {
    expect([...page().querySelectorAll("app-breadcrumb a")].map((link) => link.getAttribute("href"))).toEqual([
      "/",
      "/news",
    ]);
    expect(text("app-news-article .meta")).toBe("Eventos · 18 de junio de 2024");
    expect(text("h1")).toBe("Introducción a DL_POLY");
    expect(text(".author p")).toBe("Por Justo Rojas");
    expect(page().querySelector(".author a")?.getAttribute("href")).toBe("/members/justo-rojas");
    expect(text(".lead")).toBe("Una charla sobre dinámica molecular.");
    expect(text(".body")).toBe("Cuerpo de la noticia");
  });

  it("shares the article url and title on each network in a new tab", () => {
    const links = [...page().querySelectorAll<HTMLAnchorElement>("app-news-share a")];
    const x = new URL(links[1]!.href);

    expect(links.map((link) => new URL(link.href).hostname)).toEqual([
      "www.facebook.com",
      "x.com",
      "www.linkedin.com",
      "wa.me",
    ]);
    expect(links.every((link) => link.target === "_blank" && link.rel === "noopener noreferrer")).toBe(true);
    expect(x.searchParams.get("url")).toMatch(/\/news\/noticia-2$/);
    expect(x.searchParams.get("text")).toBe("Introducción a DL_POLY");
  });

  it("lists the latest other news with their authors and links to all of them", () => {
    expect(texts("app-latest-news h3")).toEqual(["Noticia 1", "Noticia 3", "Noticia 4"]);
    expect(texts("app-latest-news h3 + p")).toEqual(["Por Justo Rojas", "Por Justo Rojas", "Por Justo Rojas"]);
    expect(text("app-latest-news .all")).toBe("Todas las noticias (6)");
  });

  it("describes the article to search engines", () => {
    expect(structuredData).toHaveBeenCalledWith(
      expect.objectContaining({ "@type": "NewsArticle", headline: "Introducción a DL_POLY" }),
    );
  });
});
