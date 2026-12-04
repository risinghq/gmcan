import { Routes } from "@angular/router";
import { untrackedGuard } from "@app/analytics/analytics.service";
import { signedOutGuard } from "@app/dashboard/guards/admin-auth.guard";

export const routes: Routes = [
  { path: "dashboard", loadChildren: () => import("./dashboard/dashboard.routes"), canActivate: [untrackedGuard] },
  {
    path: "login",
    loadComponent: () => import("./auth/login/login.page"),
    canActivate: [untrackedGuard, signedOutGuard],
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
    canActivate: [untrackedGuard],
    title: $localize`Restablecer contraseña`,
  },
  { path: "", loadChildren: () => import("./public/public.routes") },
];
