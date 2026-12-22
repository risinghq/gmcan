import { Routes } from "@angular/router";

import { homeResolver } from "./home/resolver";
import { openSitePageGuard } from "./open-site-page.guard";
import { SITE_PATHS } from "./site-pages";

export default [
  {
    path: "",
    loadComponent: () => import("./shell/shell.layout"),
    children: [
      {
        path: "",
        loadComponent: () => import("./home/home.page"),
        resolve: { home: homeResolver },
      },
      ...SITE_PATHS.map((path) => ({ path, canActivate: [openSitePageGuard], children: [] })),
      {
        path: "join-us",
        loadComponent: () => import("./join-us/join-us.page"),
        title: $localize`Investiga con nosotros`,
      },
      {
        path: "**",
        loadComponent: () => import("@app/shared/not-found/not-found.page"),
        title: $localize`Página no encontrada`,
      },
    ],
  },
] satisfies Routes;
