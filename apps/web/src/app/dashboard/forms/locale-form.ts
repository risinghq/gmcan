import { LOCALES, type Locale, type Translations } from "@gmcan/contracts/locale";

const LOCALE_LABELS: Record<Locale, string> = { es: "Español", en: "English" };

export function localeLabel(locale: Locale): string {
  return LOCALE_LABELS[locale];
}

/** The name an admin list shows: the first content locale that has one. */
export function primaryName(translations: Translations<{ name: string }>): string {
  for (const locale of LOCALES) {
    const name = translations[locale].name;
    if (name) return name;
  }
  return "";
}
