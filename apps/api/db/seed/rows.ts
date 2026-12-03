import { LOCALES, type Locale } from "@gmcan/contracts/locale";

export const today = new Date().toISOString().split("T")[0];

export function localeRows<T, R>(byLocale: Record<Locale, T>, row: (locale: Locale, value: T) => R): R[] {
  return LOCALES.map((locale) => row(locale, byLocale[locale]));
}
