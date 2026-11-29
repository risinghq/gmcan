import { inject } from "@angular/core";
import type { ResolveFn } from "@angular/router";
import { slugParam } from "@app/shared/routing/slug-param";

import { type MemberProfile, MemberProfileDataService } from "./data";

export const memberProfileResolver: ResolveFn<MemberProfile> = (route) =>
  inject(MemberProfileDataService).load(slugParam(route));
