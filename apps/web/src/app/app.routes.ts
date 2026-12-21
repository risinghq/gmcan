import { Routes } from "@angular/router";
import { leaveRecordingGuard } from "@app/analytics/leave-recording.guard";
import { signedOutGuard } from "@app/dashboard/guards/admin-auth.guard";

export const routes: Routes = [
  {
    path: "dashboard",
    canActivate: [leaveRecordingGuard],
    loadChildren: () => import("./dashboard/dashboard.routes"),
  },
  {
    path: "login",
    loadComponent: () => import("./auth/login/login.page"),
    canActivate: [leaveRecordingGuard, signedOutGuard],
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
    canActivate: [leaveRecordingGuard],
    title: $localize`Restablecer contraseña`,
  },
  { path: "", loadChildren: () => import("./public/public.routes") },
];
