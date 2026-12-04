import { DOCUMENT } from "@angular/common";
import { PLATFORM_ID } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from "@angular/router";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { describe, expect, it, vi } from "vitest";

import { type AnalyticsIds, analyticsDashboards, analyticsIds } from "./analytics-ids";
import { AnalyticsService, untrackedGuard } from "./analytics.service";

const BOTH: AnalyticsIds = { googleAnalytics: "G-BN0V0ZPQPP", hotjar: "2162971" };

/** A page of its own, so scripts one test adds never reach another. */
function page(navigator: Partial<Navigator & { globalPrivacyControl: boolean }> = {}) {
  const document = window.document.implementation.createHTMLDocument();
  const location = { assign: vi.fn() };
  const view = { navigator, location } as unknown as Window;
  Object.defineProperty(document, "defaultView", { value: view });
  return { document, location };
}

function start(analytics: AnalyticsIds, document: Document, platform = "browser") {
  TestBed.configureTestingModule({
    providers: [
      provideRuntimeConfig({ analytics }),
      { provide: DOCUMENT, useValue: document },
      { provide: PLATFORM_ID, useValue: platform },
    ],
  });
  const analyticsService = TestBed.inject(AnalyticsService);
  analyticsService.track();
  return analyticsService;
}

const scripts = (document: Document) => [...document.querySelectorAll("script")].map((script) => script.src);

function opensMembersArea(url: string) {
  return TestBed.runInInjectionContext(() =>
    untrackedGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );
}

describe("analyticsIds", () => {
  it("keeps well-formed ids and drops malformed or missing ones", () => {
    expect(analyticsIds({ GA_MEASUREMENT_ID: " G-BN0V0ZPQPP ", HOTJAR_SITE_ID: "2162971" })).toEqual(BOTH);
    expect(analyticsIds({ GA_MEASUREMENT_ID: "UA-123", HOTJAR_SITE_ID: "<script>" })).toEqual({
      googleAnalytics: null,
      hotjar: null,
    });
    expect(analyticsIds({})).toEqual({ googleAnalytics: null, hotjar: null });
  });

  it("links the dashboard only to the trackers that are configured", () => {
    expect(analyticsDashboards({ googleAnalytics: null, hotjar: "2162971" })).toEqual([
      { name: "Hotjar", url: "https://insights.hotjar.com/sites/2162971/dashboard" },
    ]);
    expect(analyticsDashboards({ googleAnalytics: null, hotjar: null })).toEqual([]);
  });
});

describe("AnalyticsService", () => {
  it("loads each configured tracker once", () => {
    const { document } = page();
    start(BOTH, document).track();

    expect(scripts(document)).toEqual([
      "https://www.googletagmanager.com/gtag/js?id=G-BN0V0ZPQPP",
      "https://static.hotjar.com/c/hotjar-2162971.js?sv=6",
    ]);
  });

  it.each([
    ["no tracker is configured", { googleAnalytics: null, hotjar: null }, {}, "browser"],
    ["the server renders the page", BOTH, {}, "server"],
    ["the browser sends Global Privacy Control", BOTH, { globalPrivacyControl: true }, "browser"],
    ["the browser sends Do Not Track", BOTH, { doNotTrack: "1" }, "browser"],
  ] as const)("loads nothing when %s", (_case, ids, navigator, platform) => {
    const { document } = page(navigator);

    expect(start(ids, document, platform).active).toBe(false);
    expect(scripts(document)).toEqual([]);
  });
});

describe("untrackedGuard", () => {
  it("opens the members' area in place when no tracker runs", () => {
    const { document, location } = page();
    start({ googleAnalytics: null, hotjar: null }, document);

    expect(opensMembersArea("/dashboard/profile")).toBe(true);
    expect(location.assign).not.toHaveBeenCalled();
  });

  it("opens the members' area as a new page once a tracker runs", () => {
    const { document, location } = page();
    start(BOTH, document);

    expect(opensMembersArea("/dashboard/profile")).toBe(false);
    expect(location.assign).toHaveBeenCalledWith("/dashboard/profile");
  });
});
