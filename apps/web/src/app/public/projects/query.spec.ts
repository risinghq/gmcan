import type { PublicProject } from "@gmcan/contracts/public";
import { describe, expect, it } from "vitest";

import { readQuery, selectProjects } from "./query";

function project(id: number, startDate: string, extra: Partial<PublicProject> = {}): PublicProject {
  return {
    id,
    code: `B${id}`,
    title: `Proyecto ${id}`,
    description: "",
    startDate,
    endDate: null,
    researchLineId: 4,
    researchLine: "Nanosistemas hexagonales",
    fundingSource: "VRIP",
    fundingSourceCode: "vrip",
    fundedAmountMinor: 6_200_000,
    currencyCode: "pen",
    statusCode: "active",
    createdAt: null,
    updatedAt: null,
    members: [{ memberId: 1, memberSlug: "chachi-rojas", name: "Chachi Rojas", photoUrl: null }],
    ...extra,
  };
}

const projects = [
  project(1, "2018-01-01"),
  project(2, "2020-06-01"),
  project(3, "2016-01-01", { endDate: "2020-05-01" }),
  project(4, "2017-01-01", { endDate: "2019-05-01", researchLine: "Baterías" }),
];
const select = (raw: Parameters<typeof readQuery>[0], list = projects) => {
  const { items, counts } = selectProjects(list, readQuery(raw));
  return { ids: items.map(({ id }) => id), counts };
};

describe("readQuery", () => {
  it("falls back to the ongoing projects and page one for unknown values", () => {
    expect(readQuery({ status: "paused", page: "0", q: "  " })).toEqual({ status: "active", q: "", page: 1 });
  });
});

describe("selectProjects", () => {
  it("lists ongoing projects by latest start and finished ones by latest end", () => {
    expect(select({})).toEqual({ ids: [2, 1], counts: { active: 2, finished: 2 } });
    expect(select({ status: "finished" }).ids).toEqual([3, 4]);
  });

  it("searches title, line and team without accents and counts both tabs", () => {
    expect(select({ q: "PROYECTO 3 chachí" })).toEqual({ ids: [], counts: { active: 0, finished: 1 } });
    expect(select({ q: "baterias", status: "finished" }).ids).toEqual([4]);
  });

  it("pages by five", () => {
    const seven = Array.from({ length: 7 }, (_, index) => project(index + 1, `201${index}-01-01`));
    expect(select({ page: "2" }, seven).ids).toEqual([2, 1]);
  });
});
