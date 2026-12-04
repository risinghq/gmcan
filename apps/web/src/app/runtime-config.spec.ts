import { describe, expect, it } from "vitest";

import type { ServiceBinding } from "../edge-cache";
import { environment } from "../environments/environment";
import { embedRuntimeConfig, embeddedRuntimeConfig, runtimeConfigFor } from "./runtime-config";

const api: ServiceBinding = { fetch: () => Promise.resolve(new Response()) };

describe("runtimeConfigFor", () => {
  it("serves the API from the site's origin when the worker binds it", () => {
    expect(runtimeConfigFor({ api, origin: "https://site.example.test" })).toEqual({
      apiUrl: "https://site.example.test",
      appUrl: "https://site.example.test",
      analyticsToken: null,
    });
  });

  it("carries the analytics token the worker sets", () => {
    const analyticsToken = "f".repeat(32);
    expect(runtimeConfigFor({ api, origin: "https://site.example.test", analyticsToken }).analyticsToken).toBe(
      analyticsToken,
    );
  });

  it("keeps the build's URLs without a bound API", () => {
    const built = { apiUrl: environment.apiUrl, appUrl: environment.appUrl, analyticsToken: null };
    expect(runtimeConfigFor({ origin: "https://site.example.test" })).toEqual(built);
    expect(runtimeConfigFor(null)).toEqual(built);
  });
});

describe("embedded runtime config", () => {
  it("carries the config from the rendered page to the browser", () => {
    const config = {
      apiUrl: "https://site.example.test",
      appUrl: "https://site.example.test/</script>",
      analyticsToken: null,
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
