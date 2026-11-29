import { inject } from "@angular/core";
import { Routes } from "@angular/router";
import type { Derive } from "@app/shared/routing/derived-data";
import { pageTitle } from "@app/shared/routing/page-title";
import { personName } from "@app/shared/utils/person-name";
import type { PublicMemberProfile } from "@gmcan/contracts/public";

import { AboutDataService } from "./about/data";
import { detailMemberResolver } from "./detail-member/resolver";
import { detailNewsResolver } from "./detail-news/resolver";
import type { DetailNewsViewModel } from "./detail-news/types";
import { globalSearchResolver } from "./global-search/resolver";
import { homeResolver } from "./home/resolver";
import { MembersDataService } from "./members/data";
import { projectsResolver } from "./projects/resolver";
import { PublicationsDataService } from "./publications/data";
import { researchResolver } from "./research/resolver";

const newsTitle: Derive<string> = (data) => (data["news"] as DetailNewsViewModel).newsItem.title;
const memberTitle: Derive<string> = (data) => personName((data["profile"] as PublicMemberProfile).member);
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
        title: pageTitle("publications"),
      },
      { path: "news", loadComponent: () => import("./main-news/component"), title: pageTitle("news") },
      {
        path: "members",
        loadComponent: () => import("./members/page.component"),
        resolve: { groups: () => inject(MembersDataService).load() },
        title: pageTitle("members"),
      },
      {
        path: "",
        loadComponent: () => import("./section/section-layout.component"),
        children: [
          {
            path: "about",
            loadComponent: () => import("./about/about-us/page.component"),
            resolve: { about: () => inject(AboutDataService).getAbout() },
            title: pageTitle("who"),
          },
          {
            path: "about/research-lines",
            loadComponent: () => import("./research/lines/page.component"),
            resolve: { research: researchResolver },
            title: pageTitle("linesInvestigation"),
          },
          {
            path: "about/methods",
            loadComponent: () => import("./research/methods/page.component"),
            resolve: { research: researchResolver },
            title: pageTitle("methods"),
          },
          {
            path: "about/facilities",
            loadComponent: () => import("./about/facilities/page.component"),
            resolve: { facilities: () => inject(AboutDataService).getFacilities() },
            title: pageTitle("resources"),
          },
          {
            path: "about/future-work",
            loadComponent: () => import("./research/thesis-topics/page.component"),
            resolve: { research: researchResolver },
            title: pageTitle("thesisTopics"),
          },
          {
            path: "projects",
            loadComponent: () => import("./projects/component"),
            resolve: { projects: projectsResolver },
            title: pageTitle("projects"),
          },
        ],
      },
      {
        path: "news/:slug",
        loadComponent: () => import("./detail-news/component"),
        resolve: { news: detailNewsResolver },
        data: { pageTitle: newsTitle },
      },
      {
        path: "members/:slug",
        loadComponent: () => import("./detail-member/component"),
        resolve: { profile: detailMemberResolver },
        data: { pageTitle: memberTitle },
      },
      {
        path: "search",
        loadComponent: () => import("./global-search/component"),
        resolve: { search: globalSearchResolver },
        runGuardsAndResolvers: "paramsOrQueryParamsChange",
        data: { pageTitle: searchTitle },
      },
      { path: "join-us", loadComponent: () => import("./join-us/component"), title: pageTitle("join") },
      {
        path: "**",
        loadComponent: () => import("@app/shared/not-found/not-found.component"),
        title: pageTitle("notFound"),
      },
    ],
  },
] satisfies Routes;
