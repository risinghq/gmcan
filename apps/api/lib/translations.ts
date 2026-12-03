import { type Translations, translationsBy } from "@gmcan/contracts/locale";

/** Keys one record's translation rows by locale. Every write stores all locales, so a missing row is corrupt data. */
export function byLocale<R extends { locale: string }, T>(rows: readonly R[], pick: (row: R) => T): Translations<T> {
  return translationsBy((locale) => {
    const row = rows.find((tr) => tr.locale === locale);
    if (!row) throw new Error(`missing ${locale} translation`);
    return pick(row);
  });
}
