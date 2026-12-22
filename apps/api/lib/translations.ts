import {
  AboutTranslationSchema,
  EventTranslationSchema,
  GroupTranslationSchema,
  MemberTranslationSchema,
  MethodTranslationSchema,
  NewsKindTranslationSchema,
  NewsTranslationSchema,
  ProjectTranslationSchema,
  PublicationTranslationSchema,
  ResearchLineTranslationSchema,
  SoftwareTranslationSchema,
  UniversityTranslationSchema,
} from "@gmcan/contracts/admin";
import { type Locale, type Translations, translationsBy, translationsOf } from "@gmcan/contracts/locale";
import { type RawBuilder, sql } from "kysely";
import type * as z from "zod";

import { plainText } from "./plain-text.js";
import { parseStoredJson } from "./stored-json.js";

/** What each table keeps per locale in its `translations` column. */
const TRANSLATIONS = {
  about: translationsOf(AboutTranslationSchema),
  event: translationsOf(EventTranslationSchema),
  member: translationsOf(MemberTranslationSchema),
  method: translationsOf(MethodTranslationSchema),
  news: translationsOf(NewsTranslationSchema),
  news_kind: translationsOf(NewsKindTranslationSchema),
  project: translationsOf(ProjectTranslationSchema),
  publication: translationsOf(PublicationTranslationSchema),
  research_group: translationsOf(GroupTranslationSchema),
  research_line: translationsOf(ResearchLineTranslationSchema),
  software: translationsOf(SoftwareTranslationSchema),
  university: translationsOf(UniversityTranslationSchema),
};

type TranslatedTable = keyof typeof TRANSLATIONS;
type TranslationsIn<T extends TranslatedTable> = z.infer<(typeof TRANSLATIONS)[T]>;
type FieldOf<T extends TranslatedTable> = keyof TranslationsIn<T>[Locale] & string;

/** Reads one translated field in SQL. A list comes out as JSON text. */
export function translated<T extends TranslatedTable>(table: T, locale: Locale) {
  return (field: FieldOf<T>): RawBuilder<string> =>
    sql<string>`${sql.ref(`${table}.translations`)} ->> ${sql.lit(`$.${locale}.${field}`)}`;
}

/** Every locale of one row, for the forms that edit them. */
export function parseTranslations<T extends TranslatedTable>(
  table: T,
  row: { id: number; translations: string },
): TranslationsIn<T> {
  const schema = TRANSLATIONS[table] as unknown as z.ZodType<TranslationsIn<T>>;
  return parseStoredJson(row.translations, schema, `${table}:${row.id}:translations`);
}

/** News keeps the plain text of each body next to it, which the search index reads. */
export function storedNewsTranslations(translations: Translations<{ title: string; summary: string; body: string }>) {
  return JSON.stringify(
    translationsBy((locale) => ({ ...translations[locale], bodyText: plainText(translations[locale].body) })),
  );
}
