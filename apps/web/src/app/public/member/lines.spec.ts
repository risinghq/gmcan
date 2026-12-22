import type { PublicMemberProfile } from "@gmcan/contracts/public";
import { describe, expect, it } from "vitest";

import { memberLines } from "./lines";

const LINES = [
  { id: 1, name: "Nanomagnetismo" },
  { id: 2, name: "Materiales 2D" },
  { id: 3, name: "Biofísica" },
];

describe("memberLines", () => {
  it("ranks the lines of the member's projects and publications by how often they appear", () => {
    const profile = {
      projects: [{ researchLineId: 2 }],
      publications: [{ researchLineIds: [2] }, { researchLineIds: [1, 2] }],
    } as Pick<PublicMemberProfile, "projects" | "publications">;
    expect(memberLines(profile, LINES).map((line) => line.name)).toEqual(["Materiales 2D", "Nanomagnetismo"]);
  });
});
