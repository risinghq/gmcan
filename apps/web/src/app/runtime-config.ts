import { InjectionToken } from "@angular/core";

import { environment } from "../environments/environment";
import { type AnalyticsIds, NO_ANALYTICS } from "./analytics/analytics-ids";
import type { RenderContext } from "./render-context";

export interface RuntimeConfig {
  apiUrl: string;
  appUrl: string;
  analytics: AnalyticsIds;
}

/** The URLs and trackers one app instance uses: the worker's on the server, the rendered page's or /config.json's in the browser. */
export const RUNTIME_CONFIG = new InjectionToken<RuntimeConfig>("RUNTIME_CONFIG");

const EMBEDDED_ID = "runtime-config";

/** With the API bound, the site serves it from its own origin. Without it, as under `ng serve`, the build's URLs apply. */
export function runtimeConfigFor(context: RenderContext | null | undefined): RuntimeConfig {
  const analytics = context?.analytics ?? NO_ANALYTICS;
  if (context?.api) return { apiUrl: context.origin, appUrl: context.origin, analytics };
  return { apiUrl: environment.apiUrl, appUrl: environment.appUrl, analytics };
}

/** Writes the config into the rendered page, so the browser starts without asking for /config.json. */
export function embedRuntimeConfig(document: Document, config: RuntimeConfig): void {
  if (document.getElementById(EMBEDDED_ID)) return;
  const script = document.createElement("script");
  script.id = EMBEDDED_ID;
  script.type = "application/json";
  script.textContent = JSON.stringify(config).replaceAll("<", "\\u003c");
  document.head.appendChild(script);
}

/** The config a server-rendered page carries, or null on a page the server did not render. */
export function embeddedRuntimeConfig(document: Document): RuntimeConfig | null {
  const text = document.getElementById(EMBEDDED_ID)?.textContent;
  return text ? (JSON.parse(text) as RuntimeConfig) : null;
}
