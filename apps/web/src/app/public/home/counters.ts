import type { PublicHome } from "@gmcan/contracts/public";

import type { HomeCounter } from "./types";

export function homeCounters(home: Pick<PublicHome, "memberCount" | "publicationCounts">): HomeCounter[] {
  const counts = home.publicationCounts;

  return [
    { kind: "members", value: home.memberCount, link: "/members" },
    { kind: "articles", value: counts.journal_article, link: "/publications" },
    { kind: "theses", value: counts.thesis, link: "/publications", queryParams: { type: "thesis" } },
    {
      kind: "talks",
      value: counts.conference_paper,
      link: "/publications",
      queryParams: { type: "conference_paper" },
    },
  ];
}
