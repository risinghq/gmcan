import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import type { AdminMethod, AdminResearchLine } from "@gmcan/contracts/admin";
import { AdminMethodsApi, AdminResearchLinesApi } from "@gmcan/contracts/routes";
import { beforeEach, describe, expect, it } from "vitest";

import ContentIndexPage from "../content-index.page";
import MethodListPage from "./method-list.page";
import ResearchLineListPage from "./research-line-list.page";

@Component({ template: "" })
class FormStub {}

const lines = [
  { id: 1, translations: { es: { name: "Sismología" }, en: { name: "Seismology" } } },
  { id: 2, translations: { es: { name: "Geodesia" }, en: { name: "Geodesy" } } },
] as AdminResearchLine[];
const methods = [{ id: 7, translations: { es: { name: "" }, en: { name: "Receiver functions" } } }] as AdminMethod[];
const url = () => TestBed.inject(Router).url;

describe("content lists", () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: "dashboard/content", component: ContentIndexPage },
          { path: "dashboard/content/group", component: FormStub },
          { path: "dashboard/content/lines", component: ResearchLineListPage },
          { path: "dashboard/content/methods", component: MethodListPage },
          { path: "dashboard/content/methods/:id", component: FormStub },
        ]),
        provideFakeApi(
          answer(AdminResearchLinesApi.endpoints.list, () => lines),
          answer(AdminMethodsApi.endpoints.list, () => methods),
        ),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((element) => element.textContent?.trim());
  const link = (label: string) =>
    [...page().querySelectorAll<HTMLAnchorElement>("a")].find((anchor) =>
      anchor.textContent?.trim().startsWith(label),
    )!;
  const follow = async (label: string) => {
    link(label).click();
    await harness.fixture.whenStable();
  };

  it("lists the group's pages and collections under their headings", async () => {
    await harness.navigateByUrl("/dashboard/content");

    expect(texts("h2")).toEqual(["Páginas", "Listas"]);
    expect(texts(".link-row-title")).toEqual([
      "Grupo",
      "¿Quiénes somos?",
      "Líneas de investigación",
      "Métodos",
      "Equipos",
      "Software",
    ]);
  });

  it("opens a page's form from the index", async () => {
    await harness.navigateByUrl("/dashboard/content");

    await follow("Grupo");
    expect(url()).toBe("/dashboard/content/group");
  });

  it("opens a list from the index, a row's form from the list, and returns through the back link", async () => {
    await harness.navigateByUrl("/dashboard/content");

    await follow("Métodos");
    expect(url()).toBe("/dashboard/content/methods");
    expect(texts("td .row-action")).toEqual(["Receiver functions"]);

    await follow("Contenidos");
    expect(url()).toBe("/dashboard/content");

    await follow("Líneas de investigación");
    expect(texts("td .row-action")).toEqual(["Geodesia", "Sismología"]);

    await harness.navigateByUrl("/dashboard/content/methods");
    (page().querySelector("tr.clickable-row") as HTMLElement).click();
    await harness.fixture.whenStable();
    expect(url()).toBe("/dashboard/content/methods/7");
  });
});
