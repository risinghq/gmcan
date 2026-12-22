import type { Permission } from "@gmcan/contracts/admin";
import { describe, expect, it } from "vitest";

import { DASHBOARD_NAV, visibleNav } from "./nav";

const granted =
  (...capabilities: Permission[]) =>
  (capability: Permission) =>
    capabilities.includes(capability);

const paths = (capabilities: Permission[]) =>
  visibleNav(DASHBOARD_NAV, granted(...capabilities)).flatMap((section) => section.links.map((link) => link.path));

const titles = (capabilities: Permission[]) =>
  visibleNav(DASHBOARD_NAV, granted(...capabilities)).map((section) => section.title);

describe("visibleNav", () => {
  it("shows a member without capabilities only the dashboard and their own profile", () => {
    expect(paths([])).toEqual([
      "/dashboard",
      "/dashboard/profile",
      "/dashboard/me/articles",
      "/dashboard/me/theses",
      "/dashboard/me/abstracts",
    ]);
  });

  it("drops a section whose links the member may not open", () => {
    expect(titles([])).toEqual([undefined, "Mi perfil"]);
  });

  it("adds a section when the member gains its capability", () => {
    expect(titles(["publications.write"])).toEqual([undefined, "Publicaciones", "Mi perfil"]);
    expect(paths(["projects.write"])).toContain("/dashboard/projects");
  });

  it("links members and projects once, whatever their status", () => {
    const all = paths(["members.read", "projects.write"]);
    expect(all.filter((path) => path.startsWith("/dashboard/members"))).toEqual(["/dashboard/members"]);
    expect(all.filter((path) => path.startsWith("/dashboard/projects"))).toEqual(["/dashboard/projects"]);
  });

  it("shows every link to a member with every capability", () => {
    const all = DASHBOARD_NAV.flatMap((section) => section.links.map((link) => link.path));
    expect(
      paths([
        "news.write",
        "members.read",
        "publications.write",
        "projects.write",
        "content.write",
        "analytics.write",
        "email.write",
      ]),
    ).toEqual(all);
  });
});
