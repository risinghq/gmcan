/** The visit counters an administrator can turn on, and the only shape each one's identifier may have. */
export const ANALYTICS_ID = {
  cloudflare: /^[0-9a-f]{32}$/,
  google: /^G-[A-Z0-9]{4,20}$/,
  clarity: /^[a-z0-9]{6,20}$/,
} as const;

export type AnalyticsProvider = keyof typeof ANALYTICS_ID;

/** The identifier of each provider, or null for one that is off. */
export type AnalyticsSettings = Record<AnalyticsProvider, string | null>;
