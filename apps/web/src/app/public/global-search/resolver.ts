import { inject } from "@angular/core";
import type { ResolveFn } from "@angular/router";

import { GlobalSearchDataService } from "./data";
import type { GlobalSearchViewModel } from "./types";

export const globalSearchResolver: ResolveFn<GlobalSearchViewModel> = (route) =>
  inject(GlobalSearchDataService).load(route.queryParamMap.get("q") ?? "");
