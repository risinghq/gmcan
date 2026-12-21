import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthzService } from "@app/shared/services/authz.service";
import type { PublicationKindCode } from "@gmcan/contracts/public";

/** Members add their own theses. Only publication managers add the other kinds. */
export function canAddOwnPublication(authz: AuthzService, kind: PublicationKindCode): boolean {
  return kind === "thesis" || authz.can("publications.write");
}

/** Sends a member who cannot add this kind of publication back to their list. */
export function addOwnPublicationGuard(list: string, kind: PublicationKindCode): CanActivateFn {
  return (route) =>
    route.paramMap.has("id") ||
    canAddOwnPublication(inject(AuthzService), kind) ||
    inject(Router).createUrlTree([list]);
}
