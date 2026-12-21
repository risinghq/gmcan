import { TestBed } from "@angular/core/testing";
import { LookupService } from "@app/shared/services/lookup.service";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import type { PublicMemberProfile } from "@gmcan/contracts/public";
import { PublicMembersApi } from "@gmcan/contracts/routes";
import { describe, expect, it } from "vitest";

import { MemberProfileDataService, memberLines } from "./data";

const LINES = [
  { id: 1, name: "Nanomagnetismo" },
  { id: 2, name: "Materiales 2D" },
  { id: 3, name: "Biofísica" },
];

function publication(id: number, publishedAt: string, researchLineIds: number[]) {
  return {
    id,
    title: `Paper ${id}`,
    asset: null,
    abstract: "",
    doi: null,
    url: null,
    publishedAt,
    kindCode: "journal_article",
    subtype: { kindCode: "journal_article", journalArticle: { journalId: 1, issue: 4 } },
    researchLineIds,
    authors: [],
    createdAt: null,
    updatedAt: null,
  } as PublicMemberProfile["publications"][number];
}

const PROFILE = {
  member: {
    id: 9,
    slug: "ana-torres",
    firstName: "Ana",
    lastName: "Torres",
    maternalName: null,
    bio: "",
    photoUrl: null,
    roleCode: "researcher",
    memberTypeCode: "collaborator",
    prefixCode: "dr",
    former: false,
  },
  projects: [{ researchLineId: 2 }],
  publications: [publication(1, "2019-01-01", [2]), publication(2, "2023-06-01", [1, 2])],
} as PublicMemberProfile;

const LOOKUP = {
  memberTypes: () => [{ code: "collaborator", name: "Colaboradores", nameSingular: "Colaborador" }],
  memberName: () => "Dr. Ana Torres",
  researchLines: () => LINES,
  publicationKinds: () => [{ code: "journal_article", name: "Artículo" }],
  thesisKinds: () => [],
  journals: () => [{ id: 1, name: "Physics Letters A" }],
  universities: () => [],
  events: () => [],
};

describe("memberLines", () => {
  it("ranks the lines of the member's projects and publications by how often they appear", () => {
    expect(memberLines(PROFILE, LINES).map((line) => line.name)).toEqual(["Materiales 2D", "Nanomagnetismo"]);
  });
});

describe("MemberProfileDataService", () => {
  it("names the member and type and lists the publications newest first", async () => {
    TestBed.configureTestingModule({
      providers: [
        provideFakeApi(answer(PublicMembersApi.endpoints.get, () => PROFILE)),
        { provide: LookupService, useValue: LOOKUP },
      ],
    });

    const profile = await TestBed.inject(MemberProfileDataService).load("ana-torres");

    expect(profile).toMatchObject({ name: "Dr. Ana Torres", typeName: "Colaborador" });
    expect(profile.publications.map((pub) => [pub.id, pub.venue])).toEqual([
      [2, "Physics Letters A Vol. 4"],
      [1, "Physics Letters A Vol. 4"],
    ]);
  });
});
