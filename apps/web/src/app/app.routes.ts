import { Routes } from "@angular/router";
import { signedOutGuard } from "@app/dashboard/guards/admin-auth.guard";
import { openSitePageGuard } from "@app/public/open-site-page.guard";

export const routes: Routes = [
  {
    path: "dashboard",
    loadChildren: () => import("./dashboard/dashboard.routes"),
  },
  {
    path: "login",
    loadComponent: () => import("./auth/login/login.page"),
    canActivate: [signedOutGuard],
    title: $localize`Acceso miembros`,
  },
  {
    path: "error",
    loadComponent: () => import("./shared/app-error/app-error.page"),
    title: $localize`Algo salió mal`,
  },
  {
    path: "reset-password",
    loadComponent: () => import("./auth/change-pass/change-pass.page"),
    title: $localize`Restablecer contraseña`,
  },
  { path: "**", canActivate: [openSitePageGuard], children: [] },
];
