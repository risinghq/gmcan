import type { SiteLanguage } from "@app/shared/site-language";

const STYLES = {
  /** "junio 2026" */
  month: { month: "long", year: "numeric" },
  /** "12 jun 2026" */
  day: { day: "numeric", month: "short", year: "numeric" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

/** Dates are stored as UTC days, so they are read in UTC. The parts are joined with spaces in both languages. */
export function dateText(value: string, style: keyof typeof STYLES, language: SiteLanguage): string {
  const parts = new Intl.DateTimeFormat(language, { ...STYLES[style], timeZone: "UTC" }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  const names = style === "month" ? ["month", "year"] : ["day", "month", "year"];
  return names.map(part).join(" ");
}

/** "18 de junio de 2024" or "June 18, 2024", as each language writes it in a sentence. */
export function longDate(value: string, language: SiteLanguage): string {
  return new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" }).format(new Date(value));
}

export function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
