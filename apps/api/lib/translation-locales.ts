import { SUPPORTED_LOCALES } from "./locales.js";

export interface LocaleIssue {
  code: "custom";
  path: string[];
  message: string;
}

/**
 * The contracts accept any locale key, since the locale list is this deployment's setting. A body's
 * translations must hold exactly the configured locales.
 */
export function translationLocaleIssues(body: unknown): LocaleIssue[] {
  if (typeof body !== "object" || body === null || !("translations" in body)) return [];
  const { translations } = body;
  if (typeof translations !== "object" || translations === null) return [];

  const keys = new Set(Object.keys(translations));
  const missing = SUPPORTED_LOCALES.filter((locale) => !keys.has(locale)).map((locale) =>
    issue(`Missing translations.${locale}`),
  );
  const unsupported = [...keys]
    .filter((key) => !SUPPORTED_LOCALES.includes(key))
    .map((key) => issue(`Unsupported locale key: ${key}`));
  return [...missing, ...unsupported];
}

function issue(message: string): LocaleIssue {
  return { code: "custom", path: ["translations"], message };
}
