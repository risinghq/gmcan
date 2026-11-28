import { DOCUMENT } from "@angular/common";
import { ApplicationConfig, inject, mergeApplicationConfig, provideAppInitializer } from "@angular/core";
import { provideServerRendering, withRoutes } from "@angular/ssr";

import { embedRuntimeConfig } from "../runtime-config";
import { appConfig } from "./app.config";
import { serverRoutes } from "./app.routes.server";

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    provideAppInitializer(() => embedRuntimeConfig(inject(DOCUMENT))),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
