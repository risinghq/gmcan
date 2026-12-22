import type { LookupData, PublicMember } from "@gmcan/contracts/public";
import { describe, expect, it } from "vitest";

import { groupMembers } from "./groups";

const TYPES = [
  { code: "researcher", name: "Investigadores", nameSingular: "Investigador" },
  { code: "phd_student", name: "Doctorandos", nameSingular: "Doctorando" },
  { code: "collaborator", name: "Colaboradores", nameSingular: "Colaborador" },
] as LookupData["memberTypes"];

function member(firstName: string, memberTypeCode: string, former = false, lastName = "Torres") {
  return { firstName, lastName, memberTypeCode, former } as PublicMember;
}

function listed(members: PublicMember[]) {
  return groupMembers(members, TYPES, "Miembros antiguos").map((group) => [
    group.code,
    group.members.map(({ firstName }) => firstName),
  ]);
}

const CURRENT = [member("Ana", "researcher"), member("Luis", "collaborator"), member("Rosa", "researcher")];

describe("groupMembers", () => {
  it("groups members in the order of the categories and leaves out empty ones", () => {
    expect(listed(CURRENT)).toEqual([
      ["researcher", ["Ana", "Rosa"]],
      ["collaborator", ["Luis"]],
    ]);
  });

  it("puts former members of every category last, by surname", () => {
    const former = [member("Eva", "researcher", true, "Zapata"), member("Iris", "collaborator", true, "Álvarez")];
    expect(listed([...CURRENT, ...former]).at(-1)).toEqual(["former", ["Iris", "Eva"]]);
  });
});
