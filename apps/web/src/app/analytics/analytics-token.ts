export interface AnalyticsSettings {
  CF_ANALYTICS_TOKEN?: string;
}

/** The Cloudflare Web Analytics site token the web Worker's variables set. A malformed token is dropped, so a typo never writes a broken script. */
export function analyticsToken(settings: AnalyticsSettings): string | null {
  const token = settings.CF_ANALYTICS_TOKEN?.trim();
  return token && /^[0-9a-f]{32}$/.test(token) ? token : null;
}
