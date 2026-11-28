import type { Language } from "@app/shared/models/languages";
import type { PublicHome } from "@gmcan/contracts/public";

import type { HomeCounter } from "./types";

type PluralLabels = Record<"one" | "other", string>;

export function homeCounters(
  home: Pick<PublicHome, "memberCount" | "publicationCounts">,
  language: Pick<Language, "locale" | "counters">,
): HomeCounter[] {
  const plural = new Intl.PluralRules(language.locale);
  const counter = (
    value: number,
    labels: PluralLabels,
    link: string,
    queryParams?: HomeCounter["queryParams"],
  ): HomeCounter => ({
    value,
    label: plural.select(value) === "one" ? labels.one : labels.other,
    link,
    queryParams,
  });
  const { counters } = language;
  const counts = home.publicationCounts;

  return [
    counter(home.memberCount, counters.members, "/members"),
    counter(counts.journal_article, counters.articles, "/publications"),
    counter(counts.thesis, counters.theses, "/publications", { type: "thesis" }),
    counter(counts.conference_paper, counters.abstracts, "/publications", { type: "conference_paper" }),
  ];
}
