import { DOCUMENT } from "@angular/common";
import { HttpBackend } from "@angular/common/http";
import {
  ApplicationConfig,
  REQUEST_CONTEXT,
  inject,
  mergeApplicationConfig,
  provideAppInitializer,
} from "@angular/core";
import { provideServerRendering, withRoutes } from "@angular/ssr";

import { ApiBindingBackend } from "./api-binding.backend";
import { appConfig } from "./app.config";
import { serverRoutes } from "./app.routes.server";
import type { RenderContext } from "./render-context";
import { RUNTIME_CONFIG, embedRuntimeConfig, runtimeConfigFor } from "./runtime-config";

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    {
      provide: RUNTIME_CONFIG,
      useFactory: () => runtimeConfigFor(inject(REQUEST_CONTEXT, { optional: true }) as RenderContext | null),
    },
    { provide: HttpBackend, useClass: ApiBindingBackend },
    provideAppInitializer(() => embedRuntimeConfig(inject(DOCUMENT), inject(RUNTIME_CONFIG))),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
