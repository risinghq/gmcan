import { mergeApplicationConfig } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";

import AppComponent from "./app/app.component";
import { appConfig } from "./app/app.config";
import { RUNTIME_CONFIG, embeddedRuntimeConfig, type RuntimeConfig } from "./app/runtime-config";

async function fetchedRuntimeConfig(): Promise<RuntimeConfig> {
  const response = await fetch("/config.json");
  if (!response.ok) throw new Error(`Could not load /config.json: ${response.status}`);
  return (await response.json()) as RuntimeConfig;
}

async function start(): Promise<void> {
  const config = embeddedRuntimeConfig(document) ?? (await fetchedRuntimeConfig());
  const browserConfig = { providers: [{ provide: RUNTIME_CONFIG, useValue: config }] };
  await bootstrapApplication(AppComponent, mergeApplicationConfig(appConfig, browserConfig));
}

start().catch((err) => console.error(err));
