import { inject } from "@angular/core";
import type { ResolveFn } from "@angular/router";

import { ResearchDataService } from "./data";
import type { ResearchViewModel } from "./types";

export const researchResolver: ResolveFn<ResearchViewModel> = () => inject(ResearchDataService).load();
