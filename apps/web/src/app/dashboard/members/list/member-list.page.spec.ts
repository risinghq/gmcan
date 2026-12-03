import { TestBed } from "@angular/core/testing";
import { provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import type { AdminMemberListItem } from "@gmcan/contracts/admin";
import { AdminMembersApi } from "@gmcan/contracts/routes";
import { beforeEach, describe, expect, it } from "vitest";

import MemberListPage from "./member-list.page";

function member(id: number, firstName: string, isActive: number): AdminMemberListItem {
  return {
    id,
    dni: `4000000${id}`,
    email: `${firstName.toLowerCase()}@gmcan.pe`,
    firstName,
    lastName: "Rojas",
    maternalName: null,
    birthDate: null,
    bio: "",
    isActive,
    roleCode: "researcher",
    memberTypeCode: "researcher",
    memberTypeName: "Investigador",
    prefixCode: "dr",
    prefixName: "Dr.",
    photoUrl: null,
    publishability: { publishable: isActive === 1, missing: isActive ? [] : ["isActive"] },
  };
}

const members = [member(1, "Justo", 1), member(2, "Chachi", 1), member(3, "Elena", 0)];
const url = () => TestBed.inject(Router).url;

describe("MemberListPage", () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: "dashboard/members", component: MemberListPage }], withComponentInputBinding()),
        provideFakeApi(answer(AdminMembersApi.endpoints.list, () => members)),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((element) => element.textContent?.replace(/\s+/g, " ").trim());

  it("lists the active members under a counted tab with their public state", async () => {
    await harness.navigateByUrl("/dashboard/members");

    expect(texts("app-tab-links a")).toEqual(["Activos (2)", "Antiguos (1)"]);
    expect(texts("app-tab-links a[aria-current]")).toEqual(["Activos (2)"]);
    expect(texts("td .row-action").toSorted()).toEqual(["Chachi Rojas", "Justo Rojas"]);
    expect(texts("th")).toContain("Estado");
  });

  it("lists former members from the status in the URL, without the public state", async () => {
    await harness.navigateByUrl("/dashboard/members?status=former");

    expect(texts("app-tab-links a[aria-current]")).toEqual(["Antiguos (1)"]);
    expect(texts("td .row-action")).toEqual(["Elena Rojas"]);
    expect(texts("th")).not.toContain("Estado");
  });

  it("switches status through the tab link", async () => {
    await harness.navigateByUrl("/dashboard/members");

    (page().querySelectorAll("app-tab-links a")[1] as HTMLAnchorElement).click();
    await harness.fixture.whenStable();
    expect(url()).toBe("/dashboard/members?status=former");
    expect(texts("td .row-action")).toEqual(["Elena Rojas"]);

    (page().querySelectorAll("app-tab-links a")[0] as HTMLAnchorElement).click();
    await harness.fixture.whenStable();
    expect(url()).toBe("/dashboard/members");
  });
});
