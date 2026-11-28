import { inject } from "@angular/core";
import type { ResolveFn } from "@angular/router";
import { slugParam } from "@app/shared/routing/slug-param";

import { DetailNewsDataService } from "./data";
import type { DetailNewsViewModel } from "./types";

export const detailNewsResolver: ResolveFn<DetailNewsViewModel> = (route) =>
  inject(DetailNewsDataService).load(slugParam(route));
