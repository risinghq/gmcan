import { DOCUMENT } from "@angular/common";
import { PLATFORM_ID } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import type { AnalyticsSettings } from "@gmcan/contracts/analytics";
import { PublicAnalyticsApi } from "@gmcan/contracts/routes";
import { describe, expect, it, vi } from "vitest";

import { AnalyticsService } from "./analytics.service";

const TOKEN = "f".repeat(32);
const BEACON = "https://static.cloudflareinsights.com/beacon.min.js";
const GOOGLE = "https://www.googletagmanager.com/gtag/js?id=G-AB12CD34EF";
const CLARITY = "https://www.clarity.ms/tag/abcde12345";
const OFF: AnalyticsSettings = { cloudflare: null, google: null, clarity: null };
const ALL: AnalyticsSettings = { cloudflare: TOKEN, google: "G-AB12CD34EF", clarity: "abcde12345" };

/** A page of its own, so a script one test adds never reaches another. */
function page(navigator: Partial<Navigator & { globalPrivacyControl: boolean }> = {}, saved: string | null = null) {
  const document = window.document.implementation.createHTMLDocument();
  const store = new Map(saved === null ? [] : [["analytics-consent", saved]]);
  const location = { assign: vi.fn(), reload: vi.fn(), hostname: "site.example.test" };
  const localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  };
  Object.defineProperty(document, "defaultView", { value: { navigator, localStorage, location } });
  return { document, location, saved: () => store.get("analytics-consent") ?? null };
}

function start(settings: AnalyticsSettings, { document }: { document: Document }, platform = "browser") {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideFakeApi(answer(PublicAnalyticsApi.endpoints.get, () => settings)),
      { provide: DOCUMENT, useValue: document },
      { provide: PLATFORM_ID, useValue: platform },
    ],
  });
  const analytics = TestBed.inject(AnalyticsService);
  analytics.start();
  analytics.start();
  return analytics;
}

const scripts = ({ document }: { document: Document }) =>
  [...document.querySelectorAll("script")].map((script) => script.src);

describe("AnalyticsService", () => {
  it("counts with Cloudflare from the start, once and without asking", () => {
    const site = page();
    const analytics = start({ ...OFF, cloudflare: TOKEN }, site);

    expect(scripts(site)).toEqual([BEACON]);
    expect(site.document.querySelector("script")?.dataset["cfBeacon"]).toBe(JSON.stringify({ token: TOKEN }));
    expect(analytics.asking()).toBe(false);
  });

  it.each([
    ["every counter is off", OFF, {}, "browser"],
    ["the server renders the page", ALL, {}, "server"],
    ["the browser sends Global Privacy Control", ALL, { globalPrivacyControl: true }, "browser"],
    ["the browser sends Do Not Track", ALL, { doNotTrack: "1" }, "browser"],
  ] as const)("loads and asks nothing when %s", (_case, settings, navigator, platform) => {
    const site = page(navigator);
    const analytics = start(settings, site, platform);

    expect(scripts(site)).toEqual([]);
    expect(analytics.asking()).toBe(false);
  });

  it("loads Google and Clarity only after the visitor accepts", () => {
    const site = page();
    const analytics = start(ALL, site);
    expect(scripts(site)).toEqual([BEACON]);
    expect(analytics.asking()).toBe(true);

    analytics.answer(true);

    expect(scripts(site)).toEqual([BEACON, GOOGLE, CLARITY]);
    expect(analytics.asking()).toBe(false);
  });

  it("remembers a refusal on the next visit", () => {
    const site = page();
    start({ ...ALL, cloudflare: null }, site).answer(false);
    const next = page({}, site.saved());
    const analytics = start({ ...ALL, cloudflare: null }, next);

    expect(scripts(next)).toEqual([]);
    expect(analytics.asking()).toBe(false);
    expect(analytics.canReconsider()).toBe(true);
  });

  it("asks again before a counter the visitor was never asked about", () => {
    const site = page({}, JSON.stringify({ granted: true, asked: ["google"] }));
    const analytics = start(ALL, site);

    expect(analytics.asking()).toBe(true);
    expect(scripts(site)).toEqual([BEACON]);
  });

  it("starts the page again when the visitor withdraws", () => {
    const site = page({}, JSON.stringify({ granted: true, asked: ["google", "clarity"] }));
    const analytics = start(ALL, site);
    analytics.reconsider();
    expect(analytics.asking()).toBe(true);

    analytics.answer(false);

    expect(site.location.reload).toHaveBeenCalledOnce();
    expect(site.saved()).toContain('"granted":false');
  });

  it("opens a private page in a new document only while something records", () => {
    const site = page();
    const analytics = start(ALL, site);
    expect(analytics.leaveRecording("/login")).toBe(false);

    analytics.answer(true);

    expect(analytics.leaveRecording("/login")).toBe(true);
    expect(site.location.assign).toHaveBeenCalledWith("/login");
  });
});
