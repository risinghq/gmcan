import { describe, expect, it } from "vitest";

import { movedLocation } from "./moved-url";

function moved(path: string): string | undefined {
  return movedLocation(new URL(path, "https://site.test"));
}

describe("movedLocation", () => {
  it("leaves current URLs alone", () => {
    for (const path of ["/", "/news?page=2", "/en", "/en/", "/en/news/taller-dft", "/dashboard", "/homepage"]) {
      expect(moved(path)).toBeUndefined();
    }
  });

  it("moves public pages out of /home in either language", () => {
    expect(moved("/home")).toBe("/");
    expect(moved("/home/news/taller-dft?page=2")).toBe("/news/taller-dft?page=2");
    expect(moved("/en/home")).toBe("/en/");
    expect(moved("/en/home/about/future-work")).toBe("/en/about/future-work");
  });

  it("turns ?lang= links into the language's path", () => {
    expect(moved("/home/news?lang=en&page=2")).toBe("/en/news?page=2");
    expect(moved("/en/news?lang=es")).toBe("/news");
    expect(moved("/news?lang=es")).toBe("/news");
  });

  it("sends English URLs of Spanish-only pages to the Spanish build", () => {
    expect(moved("/en/dashboard/news")).toBe("/dashboard/news");
    expect(moved("/login?lang=en")).toBe("/login");
  });
});
