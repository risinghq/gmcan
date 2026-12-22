import type { Locale } from "@gmcan/contracts/locale";

import { db, readBatch } from "../../db/client.js";
import {
  CURRENCY_SYMBOLS,
  GENDER_LABELS,
  labelEntries,
  localizedOptions,
  MEMBER_TYPE_LABELS,
  PREFIX_LABELS,
  PUBLICATION_KIND_LABELS,
  ROLE_LABELS,
  THESIS_KIND_LABELS,
} from "../../lib/labels.js";
import { translated } from "../../lib/translations.js";
import { newsKindsQuery } from "../news-kind/queries.js";

export async function getLookupData(locale: Locale) {
  const event = translated("event", locale);
  const [universities, journals, events, researchLines, newsKinds] = await readBatch([
    db
      .selectFrom("university")
      .select(["id", translated("university", locale)("name").as("name")])
      .orderBy("id"),
    db.selectFrom("journal").select(["id", "name"]).orderBy("id"),
    db
      .selectFrom("event")
      .select(["id", event("name").as("name"), event("city").as("city"), event("country").as("country")])
      .orderBy("id"),
    db
      .selectFrom("research_line")
      .select(["id", translated("research_line", locale)("name").as("name")])
      .orderBy("id"),
    newsKindsQuery(locale),
  ]);

  return {
    memberTypes: labelEntries(MEMBER_TYPE_LABELS).map(([code, names]) => Object.assign({ code }, names[locale])),
    publicationKinds: localizedOptions(PUBLICATION_KIND_LABELS, locale),
    thesisKinds: localizedOptions(THESIS_KIND_LABELS, locale),
    currencies: labelEntries(CURRENCY_SYMBOLS).map(([code, symbol]) => ({ code, symbol })),
    roles: labelEntries(ROLE_LABELS).map(([code, name]) => ({ code, name })),
    genders: labelEntries(GENDER_LABELS).map(([code, name]) => ({ code, name })),
    prefixes: labelEntries(PREFIX_LABELS).map(([code, label]) => ({ code, label })),
    universities,
    journals,
    events,
    researchLines,
    newsKinds,
  };
}
