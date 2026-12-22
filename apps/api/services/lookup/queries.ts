import type { Locale } from "@gmcan/contracts/locale";

import { db, readBatch } from "../../db/client.js";
import {
  CURRENCY_SYMBOLS,
  FUNDING_SOURCE_LABELS,
  GENDER_LABELS,
  labelEntries,
  localizedOptions,
  MEMBER_TYPE_LABELS,
  NEWS_KIND_LABELS,
  PREFIX_LABELS,
  PUBLICATION_KIND_LABELS,
  ROLE_LABELS,
  THESIS_KIND_LABELS,
} from "../../lib/labels.js";
import { translated } from "../../lib/translations.js";

export async function getLookupData(locale: Locale) {
  const event = translated("event", locale);
  const [universities, journals, events, researchLines] = await readBatch([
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
  ]);

  return {
    memberTypes: labelEntries(MEMBER_TYPE_LABELS).map(([code, names]) => Object.assign({ code }, names[locale])),
    publicationKinds: localizedOptions(PUBLICATION_KIND_LABELS, locale),
    thesisKinds: localizedOptions(THESIS_KIND_LABELS, locale),
    newsKinds: localizedOptions(NEWS_KIND_LABELS, locale),
    fundingSources: labelEntries(FUNDING_SOURCE_LABELS).map(([code, name]) => ({ code, name })),
    currencies: labelEntries(CURRENCY_SYMBOLS).map(([code, symbol]) => ({ code, symbol })),
    roles: labelEntries(ROLE_LABELS).map(([code, name]) => ({ code, name })),
    genders: labelEntries(GENDER_LABELS).map(([code, name]) => ({ code, name })),
    prefixes: labelEntries(PREFIX_LABELS).map(([code, label]) => ({ code, label })),
    universities,
    journals,
    events,
    researchLines,
  };
}
