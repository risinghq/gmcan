import { TestBed } from "@angular/core/testing";
import { provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import type { ListedPublication } from "@app/public/components/publication-entry.component";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import type { PublicNewsListItem } from "@gmcan/contracts/public";
import { PublicNewsApi } from "@gmcan/contracts/routes";
import { beforeEach, describe, expect, it } from "vitest";

import type { MemberProfile } from "./data";
import MemberPage from "./member.page";

function listing(id: number): ListedPublication {
  return {
    id,
    title: `Paper ${id}`,
    asset: null,
    abstract: "",
    doi: null,
    url: null,
    publishedAt: "2020-01-01",
    kindCode: "journal_article",
    subtype: { kindCode: "journal_article", journalArticle: { journalId: 1, issue: 1 } },
    researchLineIds: [],
    authors: [
      { kind: "registered", authorOrder: 1, memberId: 9, memberSlug: "ana-torres", name: "A. Torres", photoUrl: null },
      { kind: "external", authorOrder: 2, name: "R. Cuba" },
    ],
    date: "Enero 2020",
    kindLabel: "Artículo",
    venue: null,
    place: null,
    lines: [],
  };
}

function profile(publications: number, bio = "Estudia nanoestructuras."): MemberProfile {
  return {
    member: {
      id: 9,
      slug: "ana-torres",
      firstName: "Ana",
      lastName: "Torres",
      maternalName: null,
      bio,
      photoUrl: null,
      roleCode: "researcher",
      memberTypeCode: "collaborator",
      prefixCode: "dr",
      former: false,
    },
    name: "Dr. Ana Torres",
    typeName: "Colaborador",
    lines: [{ id: 4, name: "Nanomagnetismo" }],
    publications: Array.from({ length: publications }, (_, index) => listing(index + 1)),
  };
}

function news(id: number): PublicNewsListItem {
  return {
    id,
    slug: `noticia-${id}`,
    title: `Noticia ${id}`,
    summary: "",
    publishedAt: "2024-06-01",
    asset: null,
    authorId: 1,
    authorSlug: "justo-rojas",
    newsKindCode: "event",
    authorName: "Justo Rojas",
    authorPhotoUrl: null,
    newsKindName: "Eventos",
  };
}

let shown = profile(12);
let latest: PublicNewsListItem[] = [];
const url = () => TestBed.inject(Router).url;

describe("MemberPage", () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    shown = profile(12);
    latest = [1, 2, 3, 4, 5, 6].map(news);
    TestBed.configureTestingModule({
      providers: [
        provideRuntimeConfig(),
        provideFakeApi(
          answer(PublicNewsApi.endpoints.list, () => ({
            items: latest,
            total: latest.length + 3,
            counts: { general: 0, research: 0, event: latest.length + 3 },
            years: [],
            page: 1,
            pageSize: 6,
          })),
        ),
        provideRouter(
          [{ path: "members/:slug", component: MemberPage, resolve: { profile: () => shown } }],
          withComponentInputBinding(),
        ),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((element) => element.textContent?.replace(/\s+/g, " ").trim());

  it("names the member, their type and the lines they work in", async () => {
    await harness.navigateByUrl("/members/ana-torres");

    expect(texts("h1")).toEqual(["Dr. Ana Torres"]);
    expect(texts("app-member-header p > *")).toEqual(["Colaborador", "Nanomagnetismo"]);
    expect(page().querySelector("app-member-header a")?.getAttribute("href")).toBe("/about/research-lines#line-4");
    expect(texts("app-breadcrumb li")).toEqual(["Inicio", "Miembros", "Dr. Ana Torres"]);
  });

  it("lists the five latest news beside the profile", async () => {
    await harness.navigateByUrl("/members/ana-torres");

    expect(texts("app-latest-news h3")).toEqual(["Noticia 1", "Noticia 2", "Noticia 3", "Noticia 4", "Noticia 5"]);
    expect(texts("app-latest-news li:first-child p")).toEqual(["Eventos · 1 jun 2024", "Por Justo Rojas"]);
    expect(page().querySelector("app-latest-news h3 a")?.getAttribute("href")).toBe("/news/noticia-1");
    expect(texts("app-latest-news .all")).toEqual(["Todas las noticias (9)"]);
  });

  it("leaves out the news when there is none", async () => {
    latest = [];
    await harness.navigateByUrl("/members/ana-torres");

    expect(page().querySelector("app-latest-news aside")).toBeNull();
  });

  it("shows the bio under its heading", async () => {
    await harness.navigateByUrl("/members/ana-torres");

    expect(page().querySelector("section h2")).not.toBeNull();
    expect(texts("section p")).toEqual(["Estudia nanoestructuras."]);
  });

  it("omits the bio section when there is none", async () => {
    shown = profile(1, "");
    await harness.navigateByUrl("/members/ana-torres");

    expect(page().querySelector("section")).toBeNull();
  });

  it("counts the publications, highlights the member and pages through them", async () => {
    await harness.navigateByUrl("/members/ana-torres");

    expect(texts("app-member-publications .heading > *").at(-1)).toBe("12");
    expect(page().querySelectorAll("app-publication-entry")).toHaveLength(10);
    expect(texts("app-publication-entry b")[0]).toBe("A. Torres");

    page().querySelector<HTMLElement>("app-pagination a[aria-label='Página siguiente']")?.click();
    await harness.fixture.whenStable();

    expect(url()).toBe("/members/ana-torres?page=2");
    expect(texts("app-publication-entry h3")).toEqual(["Paper 11", "Paper 12"]);
  });

  it("leaves out the publications section for a member with none", async () => {
    shown = profile(0);
    await harness.navigateByUrl("/members/ana-torres");

    expect(page().querySelector("app-member-publications")).toBeNull();
  });
});
