import * as z from "zod";

/** The site's languages. The first is the default for a request that names none of them. */
export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = LOCALES[0];

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export type Translations<T> = Record<Locale, T>;

export function translationsBy<T>(make: (locale: Locale) => T): Translations<T> {
  return Object.fromEntries(LOCALES.map((locale) => [locale, make(locale)])) as Translations<T>;
}

/** One entry per locale; a missing or extra locale is refused. */
export function translationsOf<T extends z.ZodType>(schema: T) {
  return z.strictObject(Object.fromEntries(LOCALES.map((locale) => [locale, schema])) as Record<Locale, T>);
}
