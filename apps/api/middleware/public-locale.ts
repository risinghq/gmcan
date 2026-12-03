import { DEFAULT_LOCALE, isLocale, type Locale } from "@gmcan/contracts/locale";
import type { Context, Next } from "hono";

declare module "hono" {
  interface ContextVariableMap {
    locale: Locale;
  }
}

function resolveRequestLocale(c: Context): Locale {
  const tags = (c.req.header("Accept-Language") ?? "").toLowerCase().split(",");
  const languages = tags.map((tag) => tag.split(";")[0]!.trim().split("-")[0]!);
  return languages.find(isLocale) ?? DEFAULT_LOCALE;
}

export async function requireRequestLocale(c: Context, next: Next) {
  const locale = resolveRequestLocale(c);
  c.set("locale", locale);
  c.header("Content-Language", locale);
  c.header("Vary", "Accept-Language");
  await next();
}
