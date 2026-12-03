import { describe, expect, it } from "vitest";

import { apiArea } from "./api-area";

describe("apiArea", () => {
  it.each([
    ["https://site.example.test/api/news", "public"],
    ["https://site.example.test/admin/ref/journal", "admin"],
    ["https://site.example.test/apiary", undefined],
    ["https://site.example.test/news/api/", undefined],
    ["https://site.example.test/config.json", undefined],
  ])("places %s in the %s area", (url, area) => {
    expect(apiArea(url)).toBe(area);
  });
});
