import { describe, expect, it } from "vitest";

import { pageNumber, paginate } from "./paginate";

describe("paginate", () => {
  it("slices the requested page and reports its bounds", () => {
    expect(paginate([1, 2, 3, 4, 5, 6, 7], 2, 3)).toEqual({ items: [4, 5, 6], page: 2, pages: 3, first: 4, last: 6 });
  });

  it("shows the last page for a page past the end", () => {
    expect(paginate([1, 2, 3], 9, 2)).toMatchObject({ items: [3], page: 2 });
  });

  it("reports one empty page for no items", () => {
    expect(paginate([], 1, 5)).toEqual({ items: [], page: 1, pages: 1, first: 0, last: 0 });
  });
});

describe("pageNumber", () => {
  it.each([
    [undefined, 1],
    ["0", 1],
    ["-2", 1],
    ["2.5", 1],
    ["abc", 1],
    ["3", 3],
  ])("reads %s as page %s", (raw, page) => {
    expect(pageNumber(raw)).toBe(page);
  });
});
