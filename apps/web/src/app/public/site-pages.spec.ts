import { describe, expect, it } from "vitest";

import { isSitePage } from "./site-pages";

describe("isSitePage", () => {
  it.each(["/members", "/en/members", "/members/ana-torres", "/en/members/ana-torres", "/about/methods", "/search"])(
    "sends %s to Astro",
    (path) => expect(isSitePage(new URL(path, "https://gmcan.test"))).toBe(true),
  );

  it.each(["/", "/join-us", "/members/ana/extra", "/dashboard/members", "/dashboard/members/3"])(
    "leaves %s to Angular",
    (path) => expect(isSitePage(new URL(path, "https://gmcan.test"))).toBe(false),
  );
});
