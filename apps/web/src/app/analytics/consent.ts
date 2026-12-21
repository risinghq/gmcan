import type { ConsentProvider } from "./providers";

const KEY = "analytics-consent";
const COOKIE = /^(_ga|_clck|_clsk)/;

/** What the visitor answered, and which providers the question named. */
export interface Consent {
  granted: boolean;
  asked: ConsentProvider[];
}

/** A browser that blocks storage throws, and then the visitor counts as not asked. */
export function readConsent(window: Window): Consent | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Partial<Consent> | null;
    return typeof saved?.granted === "boolean" && Array.isArray(saved.asked) ? (saved as Consent) : null;
  } catch {
    return null;
  }
}

export function saveConsent(window: Window, consent: Consent): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(consent));
  } catch {
    // The answer then lasts until the page closes.
  }
}

/** Google sets its cookies on the widest domain the browser allows, so each parent domain is tried. */
export function dropAnalyticsCookies(document: Document, hostname: string): void {
  const labels = hostname.split(".");
  const domains = labels.map((_label, index) => `; domain=${labels.slice(index).join(".")}`);
  for (const pair of document.cookie.split("; ")) {
    const name = pair.split("=")[0];
    if (!COOKIE.test(name)) continue;
    for (const domain of ["", ...domains]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
}
