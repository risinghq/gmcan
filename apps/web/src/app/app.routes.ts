import { Routes } from "@angular/router";

export const routes: Routes = [
  { path: "dashboard", loadChildren: () => import("./dashboard/dashboard.routes") },
  { path: "login", loadComponent: () => import("./auth/login/login.page"), title: $localize`Acceso miembros` },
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
  { path: "", loadChildren: () => import("./public/public.routes") },
];
