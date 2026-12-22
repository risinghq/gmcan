import { DOCUMENT, Location } from "@angular/common";
import { inject } from "@angular/core";
import type { CanActivateFn } from "@angular/router";

import { environment } from "../../environments/environment";

/** Leaves the Angular app with a full page load, since the Astro worker renders the page at this address. */
export const openSitePageGuard: CanActivateFn = (_route, state) => {
  const path = inject(Location).prepareExternalUrl(state.url);
  inject(DOCUMENT).location.assign(`${environment.siteUrl}${path}`);
  return false;
};
