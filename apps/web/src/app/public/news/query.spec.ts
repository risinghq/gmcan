import { describe, expect, it } from "vitest";

import { readNewsQuery } from "./query";

describe("readNewsQuery", () => {
  it("reads the search, category, year and page", () => {
    expect(readNewsQuery({ q: "nano", kind: "event", year: "2024", page: "2" })).toEqual({
      q: "nano",
      kind: "event",
      year: "2024",
      page: 2,
    });
  });

  it.each([{}, { kind: "sports", year: "24", page: "-1" }, { page: "x" }])("ignores what it cannot read in %o", (raw) =>
    expect(readNewsQuery(raw)).toEqual({ q: "", kind: null, year: null, page: 1 }),
  );
});
