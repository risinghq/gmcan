import { describe, expect, it } from "vitest";

import { pageSlots } from "./pagination.component";

const render = (page: number, pages: number) =>
  pageSlots(page, pages).map((slot) => ("page" in slot ? slot.page : "…"));

describe("pageSlots", () => {
  it("lists every page when there are few", () => {
    expect(render(2, 3)).toEqual([1, 2, 3]);
  });

  it("keeps the ends and the neighbours of the current page", () => {
    expect(render(5, 10)).toEqual([1, "…", 4, 5, 6, "…", 10]);
    expect(render(1, 10)).toEqual([1, 2, "…", 10]);
  });
});
