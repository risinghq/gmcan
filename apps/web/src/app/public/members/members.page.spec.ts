import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { LatestNewsService } from "@app/public/components/latest-news.service";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import type { PublicMember } from "@gmcan/contracts/public";
import { of } from "rxjs";
import { beforeEach, describe, expect, it } from "vitest";

import { groupMembers } from "./data";
import MembersPage from "./members.page";

function member(
  id: number,
  firstName: string,
  memberTypeCode: PublicMember["memberTypeCode"],
  former = false,
): PublicMember {
  return {
    id,
    slug: firstName.toLowerCase(),
    firstName,
    lastName: "Quispe",
    maternalName: null,
    bio: "",
    photoUrl: null,
    roleCode: "researcher",
    memberTypeCode,
    prefixCode: null,
    former,
  };
}

const TYPES = [
  { code: "researcher", name: "Investigadores", nameSingular: "Investigador" },
  { code: "phd_student", name: "Estudiantes de doctorado", nameSingular: "Estudiante de doctorado" },
  { code: "collaborator", name: "Colaboradores", nameSingular: "Colaborador" },
];

const MEMBERS = [member(1, "Ana", "researcher"), member(2, "Luis", "collaborator"), member(3, "Rosa", "researcher")];

function render(members: PublicMember[] = MEMBERS): HTMLElement {
  const fixture = TestBed.createComponent(MembersPage);
  fixture.componentRef.setInput("groups", groupMembers(members, TYPES));
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe("MembersPage", () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [
        provideRuntimeConfig(),
        provideRouter([]),
        { provide: LatestNewsService, useValue: { load: () => of({ items: [], total: 0 }) } },
      ],
    }),
  );

  it("lists each category in lookup order with its members and drops empty ones", () => {
    const page = render();

    const groups = [...page.querySelectorAll("app-member-group")].map((group) => [
      group.querySelector("h2")?.id,
      [...group.querySelectorAll(".name")].map((name) => name.textContent),
    ]);

    expect(groups).toEqual([
      ["researcher", ["Ana Quispe", "Rosa Quispe"]],
      ["collaborator", ["Luis Quispe"]],
    ]);
  });

  it("jumps to each category from a chip that carries its count", () => {
    const chips = [...render().querySelectorAll("app-group-nav a")].map((chip) => [
      chip.getAttribute("href"),
      chip.textContent?.replace(/\s+/g, " ").trim(),
    ]);

    expect(chips).toEqual([
      ["/#researcher", "Investigadores 2"],
      ["/#collaborator", "Colaboradores 1"],
    ]);
  });

  it("lists former members apart, last, and leaves them out of the lead", () => {
    const page = render([...MEMBERS, member(4, "Eva", "researcher", true)]);
    const last = [...page.querySelectorAll("app-member-group")].at(-1)!;

    expect(last.querySelector("h2")?.id).toBe("former");
    expect([...last.querySelectorAll(".name")].map((name) => name.textContent)).toEqual(["Eva Quispe"]);
    expect(page.querySelector("app-page-header p")?.textContent).toMatch(/^3 /);
  });

  it("counts every member in the lead", () => {
    expect(render().querySelector("app-page-header p")?.textContent).toMatch(
      /^3 investigadores, estudiantes y colaboradores\. Para proponer/,
    );
    expect(render([member(1, "Ana", "researcher")]).querySelector("app-page-header p")?.textContent).toMatch(
      /^1 integrante\./,
    );
  });
});
