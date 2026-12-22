import { describe, expect, it } from "vitest";

import { isSitePage } from "./site-pages";

describe("isSitePage", () => {
  it.each(["/", "/en", "/en/", "/members/ana-torres", "/en/about/methods", "/no/such/page", "/loginhelp"])(
    "sends %s to Astro",
    (path) => expect(isSitePage(new URL(path, "https://gmcan.test"))).toBe(true),
  );

  it.each([
    "/dashboard",
    "/dashboard/members/3",
    "/en/dashboard/members",
    "/login",
    "/en/login",
    "/reset-password",
    "/error",
  ])("leaves %s to Angular", (path) => expect(isSitePage(new URL(path, "https://gmcan.test"))).toBe(false));
});
