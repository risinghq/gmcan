import { environment } from "./environments/environment";

export interface RuntimeConfig {
  apiUrl: string;
  appUrl: string;
}

const EMBEDDED_ID = "runtime-config";

export function currentRuntimeConfig(): RuntimeConfig {
  return { apiUrl: environment.apiUrl, appUrl: environment.appUrl };
}

/** Writes the config into the rendered page, so the browser starts without asking for /config.json. */
export function embedRuntimeConfig(document: Document): void {
  if (document.getElementById(EMBEDDED_ID)) return;
  const script = document.createElement("script");
  script.id = EMBEDDED_ID;
  script.type = "application/json";
  script.textContent = JSON.stringify(currentRuntimeConfig()).replaceAll("<", "\\u003c");
  document.head.appendChild(script);
}

/** The config a server-rendered page carries, or null on a page the server did not render. */
export function embeddedRuntimeConfig(document: Document): RuntimeConfig | null {
  const text = document.getElementById(EMBEDDED_ID)?.textContent;
  return text ? (JSON.parse(text) as RuntimeConfig) : null;
}

/** Overrides the build's environment with the given values. Throws when a URL is still empty. */
export function applyRuntimeConfig(config: Partial<RuntimeConfig>): void {
  if (config.apiUrl) environment.apiUrl = config.apiUrl;
  if (config.appUrl) environment.appUrl = config.appUrl;
  if (!environment.apiUrl) throw new Error("apiUrl is required: set it to the public URL of the API.");
  if (!environment.appUrl) throw new Error("appUrl is required: set it to the public URL of this site.");
}
