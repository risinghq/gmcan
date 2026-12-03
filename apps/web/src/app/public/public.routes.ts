import { inject } from "@angular/core";
import { type ActivatedRouteSnapshot, Routes } from "@angular/router";
import { slugParam } from "@app/public/slug-param";
import type { Derive } from "@app/shared/routing/derived-data";
import { personName } from "@app/shared/utils/person-name";
import type { PublicNewsDetail } from "@gmcan/contracts/public";

import { AboutDataService } from "./about/data";
import { homeResolver } from "./home/resolver";
import type { MemberProfile } from "./member/data";
import { memberProfileResolver } from "./member/resolver";
import { MembersDataService } from "./members/data";
import { NewsArticleService } from "./news-article/data";
import { NewsListingService } from "./news/data";
import { readNewsQuery } from "./news/query";
import { ProjectsDataService } from "./projects/data";
import { PublicationsDataService } from "./publications/data";
import { researchResolver } from "./research/resolver";
import { SearchPageService } from "./search/data";

const newsTitle: Derive<string> = (data) => (data["news"] as PublicNewsDetail).title;
const memberTitle: Derive<string> = (data) => personName((data["profile"] as MemberProfile).member);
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
      {
        path: "publications",
        loadComponent: () => import("./publications/publications.page"),
        resolve: { publications: () => inject(PublicationsDataService).load() },
        title: $localize`Publicaciones`,
      },
      {
        path: "news",
        loadComponent: () => import("./news/news.page"),
        resolve: {
          news: (route: ActivatedRouteSnapshot) => inject(NewsListingService).load(readNewsQuery(route.queryParamMap)),
        },
        runGuardsAndResolvers: "paramsOrQueryParamsChange",
        title: $localize`Noticias`,
      },
      {
        path: "members",
        loadComponent: () => import("./members/members.page"),
        resolve: { groups: () => inject(MembersDataService).load() },
        title: $localize`Miembros`,
      },
      {
        path: "",
        loadComponent: () => import("./section/section.layout"),
        children: [
          {
            path: "about",
            loadComponent: () => import("./about/about-us/about-us.page"),
            resolve: { about: () => inject(AboutDataService).getAbout() },
            title: $localize`Quiénes somos`,
          },
          {
            path: "about/research-lines",
            loadComponent: () => import("./research/lines/lines.page"),
            resolve: { research: researchResolver },
            title: $localize`Líneas de investigación`,
          },
          {
            path: "about/methods",
            loadComponent: () => import("./research/methods/methods.page"),
            resolve: { research: researchResolver },
            title: $localize`Métodos`,
          },
          {
            path: "about/facilities",
            loadComponent: () => import("./about/facilities/facilities.page"),
            resolve: { facilities: () => inject(AboutDataService).getFacilities() },
            title: $localize`Instalaciones y recursos`,
          },
          {
            path: "about/future-work",
            loadComponent: () => import("./research/thesis-topics/thesis-topics.page"),
            resolve: { research: researchResolver },
            title: $localize`Temas de tesis abiertos`,
          },
          {
            path: "projects",
            loadComponent: () => import("./projects/projects.page"),
            resolve: { projects: () => inject(ProjectsDataService).load() },
            title: $localize`Proyectos`,
          },
        ],
      },
      {
        path: "news/:slug",
        loadComponent: () => import("./news-article/news-article.page"),
        resolve: { news: (route: ActivatedRouteSnapshot) => inject(NewsArticleService).load(slugParam(route)) },
        data: { pageTitle: newsTitle },
      },
      {
        path: "members/:slug",
        loadComponent: () => import("./member/member.page"),
        resolve: { profile: memberProfileResolver },
        data: { pageTitle: memberTitle },
      },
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
