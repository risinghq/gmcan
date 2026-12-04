import { DOCUMENT } from "@angular/common";
import { PLATFORM_ID } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { describe, expect, it } from "vitest";

import { analyticsToken } from "./analytics-token";
import { AnalyticsService } from "./analytics.service";

const TOKEN = "f".repeat(32);

/** A page of its own, so a script one test adds never reaches another. */
function page(navigator: Partial<Navigator & { globalPrivacyControl: boolean }> = {}) {
  const document = window.document.implementation.createHTMLDocument();
  Object.defineProperty(document, "defaultView", { value: { navigator } as unknown as Window });
  return document;
}

function track(token: string | null, document: Document, platform = "browser") {
  TestBed.configureTestingModule({
    providers: [
      provideRuntimeConfig({ analyticsToken: token }),
      { provide: DOCUMENT, useValue: document },
      { provide: PLATFORM_ID, useValue: platform },
    ],
  });
  const analytics = TestBed.inject(AnalyticsService);
  analytics.track();
  analytics.track();
}

const beacons = (document: Document) =>
  [...document.querySelectorAll("script")].map((script) => [script.src, script.dataset["cfBeacon"]]);

describe("analyticsToken", () => {
  it("keeps a well-formed token and drops a malformed or missing one", () => {
    expect(analyticsToken({ CF_ANALYTICS_TOKEN: ` ${TOKEN} ` })).toBe(TOKEN);
    expect(analyticsToken({ CF_ANALYTICS_TOKEN: `${TOKEN}"><script>` })).toBeNull();
    expect(analyticsToken({})).toBeNull();
  });
});

describe("AnalyticsService", () => {
  it("loads the beacon with the site token once", () => {
    const document = page();
    track(TOKEN, document);

    expect(beacons(document)).toEqual([
      ["https://static.cloudflareinsights.com/beacon.min.js", JSON.stringify({ token: TOKEN })],
    ]);
  });

  it.each([
    ["no token is configured", null, {}, "browser"],
    ["the server renders the page", TOKEN, {}, "server"],
    ["the browser sends Global Privacy Control", TOKEN, { globalPrivacyControl: true }, "browser"],
    ["the browser sends Do Not Track", TOKEN, { doNotTrack: "1" }, "browser"],
  ] as const)("loads nothing when %s", (_case, token, navigator, platform) => {
    const document = page(navigator);
    track(token, document, platform);

    expect(beacons(document)).toEqual([]);
  });
});
