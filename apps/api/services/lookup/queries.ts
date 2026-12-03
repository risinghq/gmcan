import type { Locale } from "@gmcan/contracts/locale";

import { db, readBatch } from "../../db/client.js";

export async function getLookupData(locale: Locale) {
  const [
    memberTypes,
    publicationKinds,
    thesisKinds,
    newsKinds,
    fundingSources,
    currencies,
    roles,
    genders,
    prefixes,
    universities,
    journals,
    events,
    researchLines,
  ] = await readBatch([
    db
      .selectFrom("member_type")
      .innerJoin("member_type_translation", (join) =>
        join
          .onRef("member_type_translation.memberTypeCode", "=", "member_type.code")
          .on("member_type_translation.locale", "=", locale),
      )
      .select([
        "member_type.code as code",
        "member_type_translation.name as name",
        "member_type_translation.nameSingular as nameSingular",
      ]),
    db
      .selectFrom("publication_kind")
      .innerJoin("publication_kind_translation", (join) =>
        join
          .onRef("publication_kind_translation.publicationKindCode", "=", "publication_kind.code")
          .on("publication_kind_translation.locale", "=", locale),
      )
      .select(["publication_kind.code as code", "publication_kind_translation.name as name"]),
    db
      .selectFrom("thesis_kind")
      .innerJoin("thesis_kind_translation", (join) =>
        join
          .onRef("thesis_kind_translation.thesisKindCode", "=", "thesis_kind.code")
          .on("thesis_kind_translation.locale", "=", locale),
      )
      .select(["thesis_kind.code as code", "thesis_kind_translation.name as name"]),
    db
      .selectFrom("news_kind")
      .innerJoin("news_kind_translation", (join) =>
        join
          .onRef("news_kind_translation.newsKindCode", "=", "news_kind.code")
          .on("news_kind_translation.locale", "=", locale),
      )
      .select(["news_kind.code as code", "news_kind_translation.name as name"]),
    db.selectFrom("funding_source").select(["code", "name"]),
    db.selectFrom("currency").select(["code", "symbol"]),
    db.selectFrom("role").select(["code", "name"]),
    db.selectFrom("gender").select(["code", "name"]),
    db.selectFrom("prefix").select(["code", "label"]),
    db
      .selectFrom("university")
      .innerJoin("university_translation", (join) =>
        join
          .onRef("university_translation.universityId", "=", "university.id")
          .on("university_translation.locale", "=", locale),
      )
      .select(["university.id as id", "university_translation.name as name"]),
    db.selectFrom("journal").select(["id", "name"]),
    db
      .selectFrom("event")
      .innerJoin("event_translation", (join) =>
        join.onRef("event_translation.eventId", "=", "event.id").on("event_translation.locale", "=", locale),
      )
      .select([
        "event.id as id",
        "event_translation.name as name",
        "event_translation.city as city",
        "event_translation.country as country",
      ]),
    db
      .selectFrom("research_line")
      .innerJoin("research_line_translation", (join) =>
        join
          .onRef("research_line_translation.researchLineId", "=", "research_line.id")
          .on("research_line_translation.locale", "=", locale),
      )
      .select(["research_line.id as id", "research_line_translation.name as name"])
      .orderBy("research_line.id"),
  ]);

  return {
    memberTypes,
    publicationKinds,
    thesisKinds,
    newsKinds,
    fundingSources,
    currencies,
    roles,
    genders,
    prefixes,
    universities,
    journals,
    events,
    researchLines,
  };
}
