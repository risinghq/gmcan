import { bootstrapApplication } from "@angular/platform-browser";

import AppComponent from "./app/app.component";
import { appConfig } from "./app/app.config";
import { applyRuntimeConfig, embeddedRuntimeConfig, type RuntimeConfig } from "./runtime-config";

async function fetchedRuntimeConfig(): Promise<RuntimeConfig> {
  const response = await fetch("/config.json");
  if (!response.ok) throw new Error(`Could not load /config.json: ${response.status}`);
  return (await response.json()) as RuntimeConfig;
}

async function start(): Promise<void> {
  applyRuntimeConfig(embeddedRuntimeConfig(document) ?? (await fetchedRuntimeConfig()));
  await bootstrapApplication(AppComponent, appConfig);
}

start().catch((err) => console.error(err));
