import { Routes } from "@angular/router";

export const routes: Routes = [
  { path: "dashboard", loadChildren: () => import("./dashboard/dashboard.routes") },
  { path: "login", loadComponent: () => import("./auth/login/page.component"), title: $localize`Acceso miembros` },
  {
    path: "error",
    loadComponent: () => import("./shared/app-error/component"),
    title: $localize`Algo salió mal`,
  },
  {
    path: "reset-password",
    loadComponent: () => import("./auth/change-pass/page.component"),
    title: $localize`Restablecer contraseña`,
  },
  { path: "", loadChildren: () => import("./public/public.routes") },
];
