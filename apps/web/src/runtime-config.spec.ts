import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { environment } from "./environments/environment";
import { applyRuntimeConfig, currentRuntimeConfig, embedRuntimeConfig, embeddedRuntimeConfig } from "./runtime-config";

describe("runtime config", () => {
  const built = { ...environment };

  beforeEach(() => {
    environment.apiUrl = "";
    environment.appUrl = "";
  });

  afterEach(() => {
    Object.assign(environment, built);
  });

  it("overrides the build's URLs with the given ones", () => {
    applyRuntimeConfig({ apiUrl: "https://app.example.test", appUrl: "https://app.example.test" });
    expect(currentRuntimeConfig()).toEqual({ apiUrl: "https://app.example.test", appUrl: "https://app.example.test" });
  });

  it("fails naming apiUrl when it is empty", () => {
    expect(() => applyRuntimeConfig({ apiUrl: "", appUrl: "https://app.example.test" })).toThrow(/apiUrl/);
  });

  it("fails naming appUrl when it is missing", () => {
    expect(() => applyRuntimeConfig({ apiUrl: "https://app.example.test" })).toThrow(/appUrl/);
  });

  it("carries the config from the rendered page to the browser", () => {
    applyRuntimeConfig({ apiUrl: "https://app.example.test", appUrl: "https://site.example.test/</script>" });
    const rendered = document.implementation.createHTMLDocument();
    embedRuntimeConfig(rendered);
    embedRuntimeConfig(rendered);

    const browser = new DOMParser().parseFromString(rendered.documentElement.outerHTML, "text/html");
    expect(browser.querySelectorAll("script").length).toBe(1);
    expect(embeddedRuntimeConfig(browser)).toEqual({
      apiUrl: "https://app.example.test",
      appUrl: "https://site.example.test/</script>",
    });
  });

  it("finds no config on a page the server did not render", () => {
    expect(embeddedRuntimeConfig(document.implementation.createHTMLDocument())).toBeNull();
  });
});
