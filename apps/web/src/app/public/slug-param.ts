import type { ActivatedRouteSnapshot } from "@angular/router";
import { RouteDataError } from "@app/shared/errors/app-error";
import { SLUG_PATTERN } from "@gmcan/contracts/formats";

/** The route's slug, or a not-found error for one the API would refuse. */
export function slugParam(route: ActivatedRouteSnapshot): string {
  const slug = String(route.params["slug"] ?? "");
  if (!SLUG_PATTERN.test(slug)) throw new RouteDataError({ code: "not_found", message: `${slug} not found` });
  return slug;
}
