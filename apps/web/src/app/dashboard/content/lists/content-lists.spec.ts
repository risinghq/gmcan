import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { MethodsService } from "@app/dashboard/services/methods.service";
import { ResearchLinesService } from "@app/dashboard/services/research-lines.service";
import { of } from "rxjs";
import { beforeEach, describe, expect, it } from "vitest";

import MethodListPage from "./method-list.page";
import ResearchLineListPage from "./research-line-list.page";

@Component({ template: "" })
class FormStub {}

const lines = [
  { id: 1, translations: { es: { name: "Sismología" }, en: { name: "Seismology" } } },
  { id: 2, translations: { es: { name: "Geodesia" }, en: { name: "Geodesy" } } },
];
const methods = [{ id: 7, translations: { es: { name: "" }, en: { name: "Receiver functions" } } }];
const url = () => TestBed.inject(Router).url;

describe("content lists", () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: "dashboard/content/lines", component: ResearchLineListPage },
          { path: "dashboard/content/methods", component: MethodListPage },
          { path: "dashboard/content/methods/:id", component: FormStub },
        ]),
        { provide: ResearchLinesService, useValue: { listAdmin: () => of(lines) } },
        { provide: MethodsService, useValue: { listAdmin: () => of(methods) } },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((element) => element.textContent?.trim());
  const tab = (label: string) =>
    [...page().querySelectorAll<HTMLAnchorElement>("app-tab-links a")].find((link) => link.textContent === label)!;

  it("opens each list at its own address and marks its tab", async () => {
    await harness.navigateByUrl("/dashboard/content/lines");

    expect(texts("app-tab-links a")).toEqual(["Grupo", "Líneas de investigación", "Métodos", "Equipos", "Software"]);
    expect(texts("app-tab-links a[aria-current]")).toEqual(["Líneas de investigación"]);
    expect(texts("td .row-action")).toEqual(["Geodesia", "Sismología"]);
  });

  it("moves between lists through the tabs and opens a row's form under its list", async () => {
    await harness.navigateByUrl("/dashboard/content/lines");

    tab("Métodos").click();
    await harness.fixture.whenStable();
    expect(url()).toBe("/dashboard/content/methods");
    expect(texts("td .row-action")).toEqual(["Receiver functions"]);

    (page().querySelector("tr.clickable-row") as HTMLElement).click();
    await harness.fixture.whenStable();
    expect(url()).toBe("/dashboard/content/methods/7");
  });
});
