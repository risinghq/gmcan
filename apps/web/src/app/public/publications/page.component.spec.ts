import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { beforeEach, describe, expect, it } from "vitest";

import type { PublicationListing, PublicationsData } from "./data";
import PublicationsPageComponent from "./page.component";

function listing(id: number, year: number, kindCode: PublicationListing["kindCode"] = "journal_article") {
  return {
    id,
    title: `Paper ${id}`,
    asset: null,
    abstract: "",
    doi: null,
    url: null,
    publishedAt: `${year}-05-01`,
    kindCode,
    subtype: { kindCode: "journal_article", journalArticle: { journalId: 1, issue: 1 } },
    researchLineIds: [],
    authors: [{ kind: "external", authorOrder: 1, name: id === 2 ? "Rosa Cuba" : "Ana Torres" }],
    updatedAt: null,
    createdAt: null,
    date: `Mayo ${year}`,
    kindLabel: "Artículo",
    venue: null,
    place: null,
    lines: [],
  } as PublicationListing;
}

const DATA: PublicationsData = {
  intro: "Producción científica del grupo.",
  publications: [1, 2, 3, 4, 5, 6, 7].map((id) => listing(id, 2025 - id)).concat(listing(8, 2024, "thesis")),
};

const url = () => TestBed.inject(Router).url;

describe("PublicationsPageComponent", () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRuntimeConfig(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [{ path: "publications", component: PublicationsPageComponent, resolve: { publications: () => DATA } }],
          withComponentInputBinding(),
        ),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((element) => element.textContent?.replace(/\s+/g, " ").trim());
  const titles = () => texts("app-publication-entry h2");

  async function click(element: HTMLElement | null | undefined): Promise<void> {
    element?.click();
    await harness.fixture.whenStable();
  }

  it("opens on articles with each kind's count and the first five", async () => {
    await harness.navigateByUrl("/publications");

    expect(texts("app-kind-tabs a")).toEqual(["Artículos (7)", "Tesis (1)", "Ponencias en congresos (0)"]);
    expect(texts("app-kind-tabs a[aria-current]")).toEqual(["Artículos (7)"]);
    expect(texts(".count")).toEqual(["Mostrando 1–5 de 7"]);
    expect(titles()).toEqual(["Paper 1", "Paper 2", "Paper 3", "Paper 4", "Paper 5"]);
  });

  it("switches kind from a tab", async () => {
    await harness.navigateByUrl("/publications?page=2");
    await click(page().querySelectorAll<HTMLElement>("app-kind-tabs a")[1]);

    expect(url()).toBe("/publications?type=thesis");
    expect(titles()).toEqual(["Paper 8"]);
  });

  it("searches by author as the reader types", async () => {
    await harness.navigateByUrl("/publications?page=2");
    const input = page().querySelector<HTMLInputElement>("input[type=search]")!;
    input.value = "rosa";
    input.dispatchEvent(new Event("input"));
    await harness.fixture.whenStable();

    expect(url()).toBe("/publications?q=rosa");
    expect(titles()).toEqual(["Paper 2"]);
  });

  it("narrows to a year from its chip", async () => {
    await harness.navigateByUrl("/publications");
    const chip = [...page().querySelectorAll<HTMLElement>(".years a")].find((a) => a.textContent?.trim() === "2021");
    await click(chip);

    expect(url()).toBe("/publications?year=2021");
    expect(titles()).toEqual(["Paper 4"]);
  });

  it("moves to the next page and marks it current", async () => {
    await harness.navigateByUrl("/publications");
    await click(page().querySelector<HTMLElement>("app-pagination a[aria-label='Página siguiente']"));

    expect(url()).toBe("/publications?page=2");
    expect(titles()).toEqual(["Paper 6", "Paper 7"]);
    expect(texts("app-pagination a[aria-current]")).toEqual(["2"]);
  });

  it("says so when nothing matches", async () => {
    await harness.navigateByUrl("/publications?q=zzz");

    expect(texts(".count")).toEqual(["Ninguna publicación coincide con la búsqueda."]);
    expect(page().querySelector("app-pagination")).toBeNull();
  });
});
