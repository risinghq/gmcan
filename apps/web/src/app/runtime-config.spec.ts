import { describe, expect, it } from "vitest";

import type { ServiceBinding } from "../edge-cache";
import { environment } from "../environments/environment";
import { NO_ANALYTICS } from "./analytics/analytics-ids";
import { embedRuntimeConfig, embeddedRuntimeConfig, runtimeConfigFor } from "./runtime-config";

const api: ServiceBinding = { fetch: () => Promise.resolve(new Response()) };

describe("runtimeConfigFor", () => {
  it("serves the API from the site's origin when the worker binds it", () => {
    expect(runtimeConfigFor({ api, origin: "https://site.example.test" })).toEqual({
      apiUrl: "https://site.example.test",
      appUrl: "https://site.example.test",
      analytics: NO_ANALYTICS,
    });
  });

  it("carries the trackers the worker turns on", () => {
    const analytics = { googleAnalytics: "G-BN0V0ZPQPP", hotjar: null };
    expect(runtimeConfigFor({ api, origin: "https://site.example.test", analytics }).analytics).toEqual(analytics);
  });

  it("keeps the build's URLs without a bound API", () => {
    const built = { apiUrl: environment.apiUrl, appUrl: environment.appUrl, analytics: NO_ANALYTICS };
    expect(runtimeConfigFor({ origin: "https://site.example.test" })).toEqual(built);
    expect(runtimeConfigFor(null)).toEqual(built);
  });
});

describe("embedded runtime config", () => {
  it("carries the config from the rendered page to the browser", () => {
    const config = {
      apiUrl: "https://site.example.test",
      appUrl: "https://site.example.test/</script>",
      analytics: NO_ANALYTICS,
    };
    const rendered = document.implementation.createHTMLDocument();
    embedRuntimeConfig(rendered, config);
    embedRuntimeConfig(rendered, config);

    const browser = new DOMParser().parseFromString(rendered.documentElement.outerHTML, "text/html");
    expect(browser.querySelectorAll("script").length).toBe(1);
    expect(embeddedRuntimeConfig(browser)).toEqual(config);
  });

  it("finds no config on a page the server did not render", () => {
    expect(embeddedRuntimeConfig(document.implementation.createHTMLDocument())).toBeNull();
  });
});
