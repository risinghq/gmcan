import { describe, expect, it } from "vitest";

import { withoutTracking } from "./tracking-params";

const cleaned = (path: string) => withoutTracking(new Request(`https://site.test${path}`)).url;

describe("withoutTracking", () => {
  it("drops what ads and social links add and keeps the page's own parameters", () => {
    expect(cleaned("/news?utm_source=x&page=2&utm_medium=y&fbclid=z&q=a%20b")).toBe(
      "https://site.test/news?page=2&q=a+b",
    );
    expect(cleaned("/?gclid=1")).toBe("https://site.test/");
  });

  it("keeps the headers of the request", () => {
    const request = new Request("https://site.test/?igsh=1", { headers: { "X-Test": "kept" } });
    expect(withoutTracking(request).headers.get("X-Test")).toBe("kept");
  });
});
