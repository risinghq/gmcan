import { describe, expect, it } from "vitest";

import { homeCounters } from "./counters";

describe("homeCounters", () => {
  it("links each count to the list it counts", () => {
    const counts = { journal_article: 15, thesis: 2, conference_paper: 0 };
    const counters = homeCounters({ memberCount: 24, publicationCounts: counts }).map((c) => [
      c.kind,
      c.value,
      c.link,
      c.queryParams?.type,
    ]);

    expect(counters).toEqual([
      ["members", 24, "/members", undefined],
      ["articles", 15, "/publications", undefined],
      ["theses", 2, "/publications", "thesis"],
      ["talks", 0, "/publications", "conference_paper"],
    ]);
  });
});
