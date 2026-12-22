import { Dialog } from "@angular/cdk/dialog";
import { ViewportScroller } from "@angular/common";
import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { createGroup } from "@app/shared/models/group";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import PublicShellLayout from "./shell.layout";

@Component({ template: "" })
class StubPage {}

const PAGES = [
  "members",
  "publications",
  "news",
  "projects",
  "about",
  "about/methods",
  "about/facilities",
  "join-us",
  "login",
  "search",
];

const header = () => document.body.querySelector("app-site-header") as HTMLElement;
const navItems = () => [...header().querySelectorAll<HTMLElement>(".main-nav .nav-item")];
const activeNavItem = () =>
  navItems()
    .filter((item) => item.classList.contains("active"))
    .map((item) => item.textContent?.trim());
const languageLinks = () => [...header().querySelectorAll<HTMLAnchorElement>(".strip [role=group] a")];

describe("PublicShellLayout", () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRuntimeConfig(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: "",
            component: PublicShellLayout,
            children: [{ path: "", component: StubPage }, ...PAGES.map((path) => ({ path, component: StubPage }))],
          },
        ]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => TestBed.inject(Dialog).closeAll());

  it("marks the research section active on a project page", async () => {
    await harness.navigateByUrl("/projects");

    expect(navItems().map((item) => item.textContent?.trim())).toEqual([
      "Nosotros",
      "Investigación",
      "Miembros",
      "Publicaciones",
      "Noticias",
    ]);
    expect(activeNavItem()).toEqual(["Investigación"]);
  });

  it("marks a top-level page current", async () => {
    await harness.navigateByUrl("/members");

    expect(activeNavItem()).toEqual(["Miembros"]);
    expect(header().querySelector(".main-nav a[aria-current=page]")?.getAttribute("href")).toBe("/members");
  });

  it("opens a section menu on click and marks its current page", async () => {
    await harness.navigateByUrl("/about/methods");
    navItems()[1].click();
    harness.detectChanges();

    const items = [...document.body.querySelectorAll<HTMLAnchorElement>("[role=menu] a")];
    expect(items.map((item) => item.getAttribute("href"))).toEqual([
      "/about/research-lines",
      "/about/methods",
      "/projects",
      "/about/future-work",
    ]);
    expect(
      items.filter((item) => item.getAttribute("aria-current") === "page").map((item) => item.getAttribute("href")),
    ).toEqual(["/about/methods"]);
  });

  it("opens the menu drawer and closes it when a page is chosen", async () => {
    await harness.navigateByUrl("/");
    const menuButton = header().querySelector<HTMLButtonElement>("[aria-label='Abrir menú']") as HTMLButtonElement;

    menuButton.click();
    await harness.fixture.whenStable();
    const drawer = document.body.querySelector("[role=dialog]") as HTMLElement;
    expect(menuButton.getAttribute("aria-expanded")).toBe("true");

    drawer.querySelector<HTMLAnchorElement>("a[href='/members']")?.click();
    await harness.fixture.whenStable();

    expect(document.body.querySelector("[role=dialog]")).toBeNull();
    expect(menuButton.getAttribute("aria-expanded")).toBe("false");
    expect(activeNavItem()).toEqual(["Miembros"]);
  });

  it("searches the site from the header and clears the box", async () => {
    await harness.navigateByUrl("/members");
    const field = header().querySelector<HTMLInputElement>("app-header-search input")!;

    field.value = "  grafeno ";
    field.form!.requestSubmit();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe("/search?q=grafeno");
    expect(field.value).toBe("");
  });

  it("scrolls to the top on another page of a list but not on a filter", async () => {
    await harness.navigateByUrl("/news");
    const scroll = vi.spyOn(TestBed.inject(ViewportScroller), "scrollToPosition");

    await harness.navigateByUrl("/news?kind=event");
    expect(scroll).not.toHaveBeenCalled();

    await harness.navigateByUrl("/news?kind=event&page=2");
    expect(scroll).toHaveBeenCalledExactlyOnceWith([0, 0]);
  });

  it("points each language at the same page and query", async () => {
    await harness.navigateByUrl("/members?page=2");

    expect(languageLinks().map((link) => link.getAttribute("href"))).toEqual(["/members?page=2", "/en/members?page=2"]);
    expect(
      languageLinks()
        .find((link) => link.getAttribute("aria-current"))
        ?.getAttribute("lang"),
    ).toBe("es");
  });

  it("shows the group's contact details in the header and footer once the group loads", async () => {
    await harness.navigateByUrl("/");
    http.expectOne("https://api.example.test/api/group").flush({
      ...createGroup(),
      fullName: "Grupo de Métodos Computacionales",
      address: "Germán Amézaga 375",
      email: "gmcan@example.test",
      phone: "+51 989 994 607",
    });
    harness.detectChanges();

    const footer = document.body.querySelector("app-site-footer") as HTMLElement;
    expect(header().querySelector(".affiliation")?.textContent).toContain("Grupo de Métodos Computacionales · ");
    expect(footer.querySelector("address")?.textContent).toBe("Germán Amézaga 375");
    expect(footer.querySelector("a[href^='tel:']")?.getAttribute("href")).toBe("tel:+51989994607");
  });

  it("shows the campus map image until the live map has loaded, and opens the lab in Google Maps", async () => {
    await harness.navigateByUrl("/");
    harness.detectChanges();

    const map = document.body.querySelector("app-campus-map") as HTMLElement;
    const google = new URL(map.querySelector<HTMLAnchorElement>("figcaption a")?.href ?? "");
    expect(map.querySelector("img")?.getAttribute("alt")).toContain("Puerta 2");
    expect(map.querySelector(".canvas")?.classList.contains("live")).toBe(false);
    expect(google.searchParams.get("query")).toBe("-12.059029,-77.081148");
  });
});
