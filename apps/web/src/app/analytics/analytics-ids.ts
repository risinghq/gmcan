/** The trackers the public site loads. A provider without an id stays off. */
export interface AnalyticsIds {
  /** A Google Analytics 4 measurement id, such as `G-BN0V0ZPQPP`. */
  googleAnalytics: string | null;
  /** A Hotjar site id, such as `2162971`. */
  hotjar: string | null;
}

export const NO_ANALYTICS: AnalyticsIds = { googleAnalytics: null, hotjar: null };

export interface AnalyticsSettings {
  GA_MEASUREMENT_ID?: string;
  HOTJAR_SITE_ID?: string;
}

/** The ids the web Worker's variables set. A malformed id is dropped, so a typo never writes a broken script. */
export function analyticsIds(settings: AnalyticsSettings): AnalyticsIds {
  const ga = settings.GA_MEASUREMENT_ID?.trim();
  const hotjar = settings.HOTJAR_SITE_ID?.trim();
  return {
    googleAnalytics: ga && /^G-[A-Z0-9]+$/.test(ga) ? ga : null,
    hotjar: hotjar && /^\d+$/.test(hotjar) ? hotjar : null,
  };
}

export interface AnalyticsDashboard {
  name: string;
  url: string;
}

/** Where an administrator reads each configured tracker's reports. */
export function analyticsDashboards(ids: AnalyticsIds): AnalyticsDashboard[] {
  return [
    ids.googleAnalytics && { name: "Google Analytics", url: "https://analytics.google.com/analytics/web/" },
    ids.hotjar && { name: "Hotjar", url: `https://insights.hotjar.com/sites/${ids.hotjar}/dashboard` },
  ].filter((dashboard): dashboard is AnalyticsDashboard => Boolean(dashboard));
}
