import type { Provider } from "@angular/core";
import { NO_ANALYTICS } from "@app/analytics/analytics-ids";
import { RUNTIME_CONFIG, type RuntimeConfig } from "@app/runtime-config";

export function provideRuntimeConfig(config: Partial<RuntimeConfig> = {}): Provider {
  const urls = {
    apiUrl: "https://api.example.test",
    appUrl: "https://site.example.test",
    analytics: NO_ANALYTICS,
    ...config,
  };
  return { provide: RUNTIME_CONFIG, useValue: urls };
}
