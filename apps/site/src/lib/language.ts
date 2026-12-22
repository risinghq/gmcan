import { languagePath, type SiteLanguage } from "@app/shared/site-language";

export interface Site {
  language: SiteLanguage;
  /** The text of the page's language. Both sit side by side, so neither can be forgotten. */
  t: (spanish: string, english: string) => string;
  /** The page's own-language URL of a site path. */
  href: (path: string) => string;
}

export function siteFor(locale: string | undefined): Site {
  const language: SiteLanguage = locale === "en" ? "en" : "es";
  return {
    language,
    t: (spanish, english) => (language === "en" ? english : spanish),
    href: (path) => languagePath(path, language),
  };
}
