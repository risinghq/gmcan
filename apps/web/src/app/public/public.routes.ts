import { inject } from "@angular/core";
import { type ActivatedRouteSnapshot, Routes } from "@angular/router";
import { slugParam } from "@app/public/slug-param";
import type { Derive } from "@app/shared/routing/derived-data";
import { personName } from "@app/shared/utils/person-name";

import { AboutDataService } from "./about/data";
import { homeResolver } from "./home/resolver";
import type { MemberProfile } from "./member/data";
import { memberProfileResolver } from "./member/resolver";
import { MembersDataService } from "./members/data";
import { type NewsArticle, NewsArticleService } from "./news-article/data";
import { NewsListingService } from "./news/data";
import { readNewsQuery } from "./news/query";
import { ProjectsDataService } from "./projects/data";
import { PublicationsDataService } from "./publications/data";
import { researchResolver } from "./research/resolver";
import { SearchPageService } from "./search/data";

const newsTitle: Derive<string> = (data) => (data["news"] as NewsArticle).item.title;
const memberTitle: Derive<string> = (data) => personName((data["profile"] as MemberProfile).member);
const searchTitle: Derive<string> = (_data, route) => route.queryParamMap.get("q") ?? "";

export default [
  {
    path: "",
    loadComponent: () => import("./shell/shell.component"),
    children: [
      {
        path: "",
        loadComponent: () => import("./home/component"),
        resolve: { home: homeResolver },
      },
      {
        path: "publications",
        loadComponent: () => import("./publications/page.component"),
        resolve: { publications: () => inject(PublicationsDataService).load() },
        title: $localize`Publicaciones`,
      },
      {
        path: "news",
        loadComponent: () => import("./news/page.component"),
        resolve: {
          news: (route: ActivatedRouteSnapshot) => inject(NewsListingService).load(readNewsQuery(route.queryParamMap)),
        },
        runGuardsAndResolvers: "paramsOrQueryParamsChange",
        title: $localize`Noticias`,
      },
      {
        path: "members",
        loadComponent: () => import("./members/page.component"),
        resolve: { groups: () => inject(MembersDataService).load() },
        title: $localize`Miembros`,
      },
      {
        path: "",
        loadComponent: () => import("./section/section-layout.component"),
        children: [
          {
            path: "about",
            loadComponent: () => import("./about/about-us/page.component"),
            resolve: { about: () => inject(AboutDataService).getAbout() },
            title: $localize`Quiénes somos`,
          },
          {
            path: "about/research-lines",
            loadComponent: () => import("./research/lines/page.component"),
            resolve: { research: researchResolver },
            title: $localize`Líneas de investigación`,
          },
          {
            path: "about/methods",
            loadComponent: () => import("./research/methods/page.component"),
            resolve: { research: researchResolver },
            title: $localize`Métodos`,
          },
          {
            path: "about/facilities",
            loadComponent: () => import("./about/facilities/page.component"),
            resolve: { facilities: () => inject(AboutDataService).getFacilities() },
            title: $localize`Instalaciones y recursos`,
          },
          {
            path: "about/future-work",
            loadComponent: () => import("./research/thesis-topics/page.component"),
            resolve: { research: researchResolver },
            title: $localize`Temas de tesis abiertos`,
          },
          {
            path: "projects",
            loadComponent: () => import("./projects/page.component"),
            resolve: { projects: () => inject(ProjectsDataService).load() },
            title: $localize`Proyectos`,
          },
        ],
      },
      {
        path: "news/:slug",
        loadComponent: () => import("./news-article/page.component"),
        resolve: { news: (route: ActivatedRouteSnapshot) => inject(NewsArticleService).load(slugParam(route)) },
        data: { pageTitle: newsTitle },
      },
      {
        path: "members/:slug",
        loadComponent: () => import("./member/page.component"),
        resolve: { profile: memberProfileResolver },
        data: { pageTitle: memberTitle },
      },
      {
        path: "search",
        loadComponent: () => import("./search/page.component"),
        resolve: {
          search: (route: ActivatedRouteSnapshot) => inject(SearchPageService).load(route.queryParamMap.get("q") ?? ""),
        },
        runGuardsAndResolvers: (from, to) => from.queryParamMap.get("q") !== to.queryParamMap.get("q"),
        data: { pageTitle: searchTitle },
      },
      {
        path: "join-us",
        loadComponent: () => import("./join-us/page.component"),
        title: $localize`Investiga con nosotros`,
      },
      {
        path: "**",
        loadComponent: () => import("@app/shared/not-found/not-found.component"),
        title: $localize`Página no encontrada`,
      },
    ],
  },
] satisfies Routes;
