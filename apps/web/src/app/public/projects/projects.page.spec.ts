import { TestBed } from "@angular/core/testing";
import { provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import type { PublicProject } from "@gmcan/contracts/public";
import { beforeEach, describe, expect, it } from "vitest";

import { type ProjectsData, splitProjects } from "./data";
import ProjectsPage from "./projects.page";

function project(id: number, startDate: string, endDate: string | null = null): PublicProject {
  return {
    id,
    title: `Proyecto ${id}`,
    code: `B${id}`,
    fundedAmountMinor: 6200000,
    description: "Dinámica molecular del h-BNC.",
    statusCode: endDate ? "completed" : "active",
    startDate,
    endDate,
    researchLineId: 4,
    currencyCode: "pen",
    fundingSourceCode: "vrip",
    researchLine: "Nanosistemas hexagonales",
    fundingSource: "VRIP",
    createdAt: null,
    updatedAt: null,
    members: [
      { memberId: 1, memberSlug: "justo-rojas", name: "Justo Rojas", photoUrl: null },
      { memberId: 2, memberSlug: "chachi-rojas", name: "Chachi Rojas", photoUrl: null },
    ],
  };
}

let data: ProjectsData;
const url = () => TestBed.inject(Router).url;

describe("ProjectsPage", () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    data = {
      lead: "Proyectos financiados con fondos concursables.",
      projects: splitProjects([
        project(1, "2019-03-01"),
        project(2, "2020-06-01"),
        project(3, "2018-01-01", "2020-05-31"),
      ]),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: "projects", component: ProjectsPage, resolve: { projects: () => data } }],
          withComponentInputBinding(),
        ),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((element) => element.textContent?.replace(/\s+/g, " ").trim());

  it("lists the ongoing projects newest first under a counted tab", async () => {
    await harness.navigateByUrl("/projects");

    expect(texts("app-page-header p")).toEqual(["Proyectos financiados con fondos concursables."]);
    expect(texts("app-tab-links a")).toEqual(["En ejecución (2)", "Concluidos (1)"]);
    expect(texts("app-tab-links a[aria-current]")).toEqual(["En ejecución (2)"]);
    expect(texts("app-project-entry h2")).toEqual(["Proyecto 2", "Proyecto 1"]);
  });

  it("shows each project's code, period, line, funding and people responsible", async () => {
    await harness.navigateByUrl("/projects");
    const entry = page().querySelector("app-project-entry") as HTMLElement;
    const terms = [...entry.querySelectorAll("dt")].map((term) => [
      term.textContent?.trim(),
      term.nextElementSibling?.textContent?.replace(/\s+/g, " ").trim(),
    ]);

    expect(entry.querySelector(".meta")?.textContent?.replace(/\s+/g, " ").trim()).toBe("B2 · desde junio 2020");
    expect(terms).toEqual([
      ["Línea", "Nanosistemas hexagonales"],
      ["Financiamiento", "VRIP · S/ 62,000.00"],
      ["Responsables", "Justo Rojas, Chachi Rojas"],
    ]);
    expect(entry.querySelector("dd a")?.getAttribute("href")).toBe("/about/research-lines#line-4");
    expect(entry.querySelector("details")?.open).toBe(false);
  });

  it("switches to the finished projects through the tab", async () => {
    await harness.navigateByUrl("/projects");

    (page().querySelectorAll<HTMLElement>("app-tab-links a")[1] as HTMLElement).click();
    await harness.fixture.whenStable();

    expect(url()).toBe("/projects?status=finished");
    expect(texts("app-tab-links a[aria-current]")).toEqual(["Concluidos (1)"]);
    expect(texts("app-project-entry h2")).toEqual(["Proyecto 3"]);
    expect(texts("app-project-entry .meta")).toEqual(["B3 · enero 2018 – mayo 2020"]);
  });

  it("filters both tabs by title, line or team and keeps the search across tabs", async () => {
    await harness.navigateByUrl("/projects");
    const field = page().querySelector<HTMLInputElement>("app-search-field input")!;

    field.value = "PROYECTO 3 chachí";
    field.dispatchEvent(new Event("input"));
    await harness.fixture.whenStable();

    expect(texts("app-tab-links a")).toEqual(["En ejecución (0)", "Concluidos (1)"]);
    expect(page().querySelector(".empty")).not.toBeNull();

    page().querySelectorAll<HTMLElement>("app-tab-links a")[1]!.click();
    await harness.fixture.whenStable();

    expect(texts("app-project-entry h2")).toEqual(["Proyecto 3"]);
    expect(page().querySelector<HTMLInputElement>("app-search-field input")!.value).toBe("PROYECTO 3 chachí");
  });

  it("pages the list by five and returns to the first page on a new search", async () => {
    const seven = Array.from({ length: 7 }, (_, index) => project(index + 1, `201${index}-01-01`));
    data = { ...data, projects: splitProjects(seven) };
    await harness.navigateByUrl("/projects?page=2");
    expect(texts("app-project-entry h2")).toEqual(["Proyecto 2", "Proyecto 1"]);

    const field = page().querySelector<HTMLInputElement>("app-search-field input")!;
    field.value = "proyecto";
    field.dispatchEvent(new Event("input"));
    await harness.fixture.whenStable();
    expect(url()).toBe("/projects?q=proyecto");
  });

  it("says so when a tab has no projects", async () => {
    data = { ...data, projects: { ...data.projects, finished: [] } };
    await harness.navigateByUrl("/projects?status=finished");

    expect(page().querySelector("app-project-entry")).toBeNull();
    expect(page().querySelector(".empty")).not.toBeNull();
  });
});
