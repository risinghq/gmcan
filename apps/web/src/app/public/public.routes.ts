import { inject } from "@angular/core";
import { type ActivatedRouteSnapshot, Routes } from "@angular/router";
import type { Derive } from "@app/shared/routing/derived-data";

import { homeResolver } from "./home/resolver";
import { openSitePageGuard } from "./open-site-page.guard";
import { SearchPageService } from "./search/data";
import { SITE_PATHS } from "./site-pages";

const searchTitle: Derive<string> = (_data, route) => route.queryParamMap.get("q") ?? "";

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
        path: "search",
        loadComponent: () => import("./search/search.page"),
        resolve: {
          search: (route: ActivatedRouteSnapshot) => inject(SearchPageService).load(route.queryParamMap.get("q") ?? ""),
        },
        runGuardsAndResolvers: (from, to) => from.queryParamMap.get("q") !== to.queryParamMap.get("q"),
        data: { pageTitle: searchTitle },
      },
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
