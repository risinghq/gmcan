import { ANALYTICS_ID, type AnalyticsProvider, type AnalyticsSettings } from "@gmcan/contracts/analytics";

export const PROVIDER_NAME: Record<AnalyticsProvider, string> = {
  cloudflare: "Cloudflare Web Analytics",
  google: "Google Analytics",
  clarity: "Microsoft Clarity",
};

/** The providers that keep cookies in the visitor's browser, so they wait for the visitor's permission. */
export type ConsentProvider = Exclude<AnalyticsProvider, "cloudflare">;
export const CONSENT_PROVIDERS: readonly ConsentProvider[] = ["google", "clarity"];

/** Where the identifier sits inside the code or the address each provider gives. */
const EMBEDDED: Record<AnalyticsProvider, RegExp> = {
  cloudflare: /\b([0-9a-f]{32})\b/,
  google: /\b(G-[A-Z0-9]{4,20})\b/,
  clarity: /(?:\/tag\/|\/projects\/view\/|"script",\s*")([a-z0-9]{6,20})\b/,
};

/** The identifier in what an administrator pasted: the identifier itself or the provider's whole code. */
export function idFrom(provider: AnalyticsProvider, text: string): string | null {
  const pasted = text.trim();
  if (ANALYTICS_ID[provider].test(pasted)) return pasted;
  return EMBEDDED[provider].exec(pasted)?.[1] ?? null;
}

export interface EnabledProvider {
  provider: AnalyticsProvider;
  name: string;
  /** Where an administrator reads this provider's numbers. */
  reports: string;
}

function reportUrl(provider: AnalyticsProvider, id: string): string {
  switch (provider) {
    case "cloudflare":
      return "https://dash.cloudflare.com/?to=/:account/web-analytics";
    case "google":
      return "https://analytics.google.com/";
    case "clarity":
      return `https://clarity.microsoft.com/projects/view/${id}/dashboard`;
  }
}

export function enabledProviders(settings: AnalyticsSettings): EnabledProvider[] {
  return (Object.keys(PROVIDER_NAME) as AnalyticsProvider[]).flatMap((provider) => {
    const id = settings[provider];
    return id ? [{ provider, name: PROVIDER_NAME[provider], reports: reportUrl(provider, id) }] : [];
  });
}
