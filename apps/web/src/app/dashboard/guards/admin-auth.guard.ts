import { inject } from "@angular/core";
import { CanActivateChildFn, CanActivateFn, CanMatchFn, Router, UrlTree } from "@angular/router";
import { AuthService } from "@app/shared/services/auth.service";
import { map, type Observable } from "rxjs";

function requireAdminSession(): Observable<boolean | UrlTree> {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.tryRestoreSession().pipe(map((user) => (user ? true : router.createUrlTree(["/login"]))));
}

/** A signed-in member who opens the login page goes straight to the dashboard. */
export const signedOutGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AuthService)
    .tryRestoreSession()
    .pipe(map((user) => (user ? router.createUrlTree(["/dashboard"]) : true)));
};

export const adminCanMatchGuard: CanMatchFn = () => requireAdminSession();

export const adminCanActivateChildGuard: CanActivateChildFn = () => requireAdminSession();
