import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { LatestNewsService } from "@app/public/components/latest-news.service";
import { of } from "rxjs";
import { beforeEach, describe, expect, it } from "vitest";

import SectionLayout from "./section.layout";

@Component({ template: "" })
class StubPage {}

const NEWS = { slug: "grafeno", title: "Grafeno en la UNMSM", publishedAt: "2025-05-01", asset: null };

const PAGES = ["about", "about/research-lines", "about/methods", "about/facilities", "about/future-work", "projects"];

async function open(url: string): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    providers: [
      { provide: LatestNewsService, useValue: { load: () => of({ items: [NEWS], total: 1 }) } },
      provideRouter([
        {
          path: "",
          component: SectionLayout,
          children: PAGES.map((path) => ({ path, component: StubPage })),
        },
      ]),
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  harness.detectChanges();
  return harness.routeNativeElement!;
}

function sideLinks(page: HTMLElement): string[] {
  return [...page.querySelectorAll<HTMLAnchorElement>("app-section-nav a")].map((a) => a.getAttribute("href")!);
}

function current(page: HTMLElement): string[] {
  return [...page.querySelectorAll("[aria-current='page']")].map((node) => node.textContent!.trim());
}

describe("SectionLayout", () => {
  beforeEach(() => TestBed.resetTestingModule());

  it("lists the research pages, projects included, and marks the open one", async () => {
    const page = await open("/projects");

    expect(sideLinks(page)).toEqual(["/about/research-lines", "/about/methods", "/projects", "/about/future-work"]);
    expect(current(page)).toEqual(["Proyectos", "Proyectos"]);
  });

  it("lists the about pages with services as a link into the about page", async () => {
    const page = await open("/about");

    expect(sideLinks(page)).toEqual(["/about", "/about#servicios", "/about/facilities"]);
    expect(current(page)).toEqual(["Quiénes somos", "Quiénes somos"]);
  });

  it("ends each page with the latest news", async () => {
    const page = await open("/projects");

    expect(page.querySelector("app-latest-news a[href='/news/grafeno']")?.textContent).toContain("Grafeno en la UNMSM");
  });

  it("traces home, section and page in the breadcrumb when the url carries a query", async () => {
    const page = await open("/about/methods?ref=newsletter");
    const crumbs = [...page.querySelectorAll("app-breadcrumb li")].map((li) => li.textContent!.trim());

    expect(crumbs).toEqual(["Inicio", "Investigación", "Métodos"]);
    expect(page.querySelector("app-breadcrumb a")?.getAttribute("href")).toBe("/");
  });
});
