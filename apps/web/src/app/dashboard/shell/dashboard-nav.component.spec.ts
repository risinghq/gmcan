import { Dialog } from "@angular/cdk/dialog";
import { Component, Injector } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { drawerConfig } from "@app/shared/overlay/overlay-config";
import { AuthzService } from "@app/shared/services/authz.service";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DashboardNavComponent } from "./dashboard-nav.component";

@Component({ template: "" })
class StubPage {}

describe("DashboardNavComponent", () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: "**", component: StubPage }])] });
    TestBed.inject(AuthzService).setCapabilities(["news.write"]);
    harness = await RouterTestingHarness.create("/dashboard/news/4");
  });

  afterEach(() => TestBed.inject(Dialog).closeAll());

  async function openDrawer(): Promise<HTMLElement> {
    const injector = TestBed.inject(Injector);
    TestBed.inject(Dialog).open(DashboardNavComponent, drawerConfig(injector, "left", "280px", "Menú lateral"));
    await harness.fixture.whenStable();
    return document.body.querySelector("[role=dialog]") as HTMLElement;
  }

  it("marks the list of the open record as the current page", async () => {
    const drawer = await openDrawer();

    expect(drawer.querySelector("a[aria-current=page]")?.getAttribute("href")).toBe("/dashboard/news");
  });

  it("closes the drawer when a section is chosen", async () => {
    const drawer = await openDrawer();

    drawer.querySelector<HTMLAnchorElement>("a[href='/dashboard/profile']")?.click();
    await harness.fixture.whenStable();

    expect(document.body.querySelector("[role=dialog]")).toBeNull();
  });
});
