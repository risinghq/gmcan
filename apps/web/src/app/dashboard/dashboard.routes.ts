import { inject } from "@angular/core";
import { Route, Routes } from "@angular/router";
import {
  adminAboutResolver,
  adminGroupResolver,
  contentGroupIdResolver,
  equipmentItemResolver,
  methodItemResolver,
  methodOptionsResolver,
  researchLineItemResolver,
  softwareItemResolver,
  softwareOptionsResolver,
} from "@app/dashboard/content/content.resolvers";
import {
  adminEventsResolver,
  memberOptionsResolver,
  adminResearchLinesResolver,
  authorCandidatesResolver,
  eventItemResolver,
  fundingSourceItemResolver,
  fundingSourcesResolver,
  journalItemResolver,
  memberResolver,
  ownProfileResolver,
  newsItemResolver,
  newsKindItemResolver,
  projectItemResolver,
  publicationItemResolver,
  universityItemResolver,
} from "@app/dashboard/dashboard.resolvers";
import {
  memberEditTitle,
  newsToolbarBadge,
  projectEditTitle,
  publicationEditTitle,
} from "@app/dashboard/dashboard.route-data";
import { adminCanActivateChildGuard, adminCanMatchGuard } from "@app/dashboard/guards/admin-auth.guard";
import { canDeactivateGuard } from "@app/dashboard/guards/deactivate.guard";
import { addOwnPublicationGuard } from "@app/dashboard/guards/own-publication.guard";
import type { Derive } from "@app/shared/routing/derived-data";
import { ApiClient } from "@app/shared/services/api-client";
import type { PublicationKindCode } from "@gmcan/contracts/public";
import { AdminAnalyticsApi, AdminEmailApi } from "@gmcan/contracts/routes";

import { ANALYTICS_FORM, EMAIL_FORM, LIST } from "./paths";

const ROOT = LIST.home.length + 1;

/** A child route path for a LIST entry, relative to the dashboard. */
function at(list: string, suffix = ""): string {
  return list.slice(ROOT) + suffix;
}

type EditRoute = Pick<Route, "title" | "data">;

/** The add and edit routes of one form. The edit route's data is merged over the shared data. */
function form(list: string, route: Omit<Route, "path">, add: string, edit: EditRoute): Routes {
  const shared = { ...route, canDeactivate: [canDeactivateGuard] };
  return [
    { ...shared, path: at(list, "/new"), title: add },
    { ...shared, path: at(list, "/:id"), title: edit.title, data: { ...route.data, ...edit.data } },
  ];
}

function pageTitle(derive: Derive<string>): EditRoute {
  return { data: { pageTitle: derive } };
}

const PUBLICATION_RESOLVE = {
  item: publicationItemResolver,
  authorCandidates: authorCandidatesResolver,
  researchLines: adminResearchLinesResolver,
};

function publicationForms(list: string, kind: PublicationKindCode, section: string, noun: string, own = false): Routes {
  const resolve =
    kind === "conference_paper" ? { ...PUBLICATION_RESOLVE, events: adminEventsResolver } : PUBLICATION_RESOLVE;
  return form(
    list,
    {
      loadComponent: () => import("./publications/publication.page"),
      resolve,
      data: { kind, list, own },
      canActivate: own ? [addOwnPublicationGuard(list, kind)] : [],
    },
    `${section} - Agregar ${noun}`,
    pageTitle(publicationEditTitle(section)),
  );
}

function myPublications(list: string, kind: PublicationKindCode, title: string, noun: string): Routes {
  return [
    {
      path: at(list),
      loadComponent: () => import("./publications/mine/my-publications.page"),
      data: { kind, list },
      title,
    },
    ...publicationForms(list, kind, title, noun, true),
  ];
}

const PROJECT_RESOLVE = {
  item: projectItemResolver,
  members: memberOptionsResolver,
  researchLines: adminResearchLinesResolver,
  fundingSources: fundingSourcesResolver,
};

export default [
  {
    path: "",
    loadComponent: () => import("./shell/shell.layout"),
    canMatch: [adminCanMatchGuard],
    canActivateChild: [adminCanActivateChildGuard],
    title: "Administrador",
    children: [
      { path: "", loadComponent: () => import("./home/dashboard.page"), title: "Dashboard" },

      { path: at(LIST.news), loadComponent: () => import("./news/list/news-list.page"), title: "Noticias" },
      {
        path: at(LIST.newsCategories),
        loadComponent: () => import("./news/list/news-categories.page"),
        title: "Noticias - Categorías",
      },
      ...form(
        LIST.newsCategories,
        { loadComponent: () => import("./news/news-category.page"), resolve: { item: newsKindItemResolver } },
        "Noticias - Agregar categoría",
        { title: "Noticias - Editar categoría" },
      ),
      ...form(
        LIST.news,
        {
          loadComponent: () => import("./news/news.page"),
          resolve: { item: newsItemResolver, authors: memberOptionsResolver },
        },
        "Noticias - Agregar noticia",
        { title: "Noticias - Editar noticia", data: { toolbarBadge: newsToolbarBadge } },
      ),

      { path: at(LIST.members), loadComponent: () => import("./members/list/member-list.page"), title: "Miembros" },
      ...form(
        LIST.members,
        { loadComponent: () => import("./members/member.page"), resolve: { item: memberResolver } },
        "Miembros - Agregar miembro",
        pageTitle(memberEditTitle),
      ),

      { path: at(LIST.projects), loadComponent: () => import("./projects/list/project-list.page"), title: "Proyectos" },
      {
        path: at(LIST.fundingSources),
        loadComponent: () => import("./projects/funding/funding-source-list.page"),
        title: "Proyectos - Fuentes de financiamiento",
      },
      ...form(
        LIST.fundingSources,
        {
          loadComponent: () => import("./projects/funding/funding-source.page"),
          resolve: { item: fundingSourceItemResolver },
        },
        "Proyectos - Agregar fuente de financiamiento",
        { title: "Proyectos - Editar fuente de financiamiento" },
      ),
      ...form(
        LIST.projects,
        { loadComponent: () => import("./projects/project.page"), resolve: PROJECT_RESOLVE },
        "Proyectos - Agregar proyecto",
        pageTitle(projectEditTitle),
      ),

      {
        path: at(LIST.articles),
        loadComponent: () => import("./publications/lists/article-list.page"),
        title: "Artículos",
      },
      {
        path: at(LIST.journals),
        loadComponent: () => import("./publications/lists/journal-list.page"),
        title: "Artículos - Revistas",
      },
      ...form(
        LIST.journals,
        { loadComponent: () => import("./publications/journal.page"), resolve: { item: journalItemResolver } },
        "Artículos - Agregar revista",
        { title: "Artículos - Editar revista" },
      ),
      ...publicationForms(LIST.articles, "journal_article", "Artículos", "artículo"),

      { path: at(LIST.theses), loadComponent: () => import("./publications/lists/thesis-list.page"), title: "Tesis" },
      {
        path: at(LIST.universities),
        loadComponent: () => import("./publications/lists/university-list.page"),
        title: "Tesis - Universidades",
      },
      ...form(
        LIST.universities,
        { loadComponent: () => import("./publications/university.page"), resolve: { item: universityItemResolver } },
        "Tesis - Agregar universidad",
        { title: "Tesis - Editar universidad" },
      ),
      ...publicationForms(LIST.theses, "thesis", "Tesis", "tesis"),

      {
        path: at(LIST.abstracts),
        loadComponent: () => import("./publications/lists/abstract-list.page"),
        title: "Resúmenes en eventos",
      },
      {
        path: at(LIST.events),
        loadComponent: () => import("./publications/lists/event-list.page"),
        title: "Resúmenes - Eventos",
      },
      ...form(
        LIST.events,
        { loadComponent: () => import("./publications/event.page"), resolve: { item: eventItemResolver } },
        "Resúmenes - Agregar evento",
        { title: "Resúmenes - Editar evento" },
      ),
      ...publicationForms(LIST.abstracts, "conference_paper", "Resúmenes", "resumen"),

      {
        path: at(LIST.profile),
        loadComponent: () => import("./profile/profile.page"),
        resolve: { item: ownProfileResolver },
        title: "Mi perfil",
        canDeactivate: [canDeactivateGuard],
      },
      ...myPublications(LIST.myArticles, "journal_article", "Mis artículos", "artículo"),
      ...myPublications(LIST.myTheses, "thesis", "Mis tesis", "tesis"),
      ...myPublications(LIST.myAbstracts, "conference_paper", "Mis resúmenes en eventos", "resumen"),

      { path: at(LIST.content), loadComponent: () => import("./content/content-index.page"), title: "Contenidos" },
      {
        path: at(LIST.researchLines),
        loadComponent: () => import("./content/lists/research-line-list.page"),
        title: "Contenidos - Líneas de investigación",
      },
      {
        path: at(LIST.methods),
        loadComponent: () => import("./content/lists/method-list.page"),
        title: "Contenidos - Métodos",
      },
      {
        path: at(LIST.equipment),
        loadComponent: () => import("./content/lists/equipment-list.page"),
        title: "Contenidos - Equipos",
      },
      {
        path: at(LIST.software),
        loadComponent: () => import("./content/lists/software-list.page"),
        title: "Contenidos - Software",
      },
      {
        path: at(ANALYTICS_FORM),
        loadComponent: () => import("./analytics/analytics.page"),
        resolve: { settings: () => inject(ApiClient).call(AdminAnalyticsApi.endpoints.get) },
        title: "Visitas del sitio",
        canDeactivate: [canDeactivateGuard],
      },
      {
        path: at(EMAIL_FORM),
        loadComponent: () => import("./email/email.page"),
        resolve: { settings: () => inject(ApiClient).call(AdminEmailApi.endpoints.get) },
        title: "Correo de solicitudes",
        canDeactivate: [canDeactivateGuard],
      },
      {
        path: at(LIST.content, "/group"),
        loadComponent: () => import("./content/forms/group.page"),
        resolve: { group: adminGroupResolver },
        title: "Contenidos - Editar grupo",
        canDeactivate: [canDeactivateGuard],
      },
      {
        path: at(LIST.content, "/about"),
        loadComponent: () => import("./content/forms/about.page"),
        resolve: { about: adminAboutResolver },
        title: "Contenidos - Editar ¿Quiénes somos?",
        canDeactivate: [canDeactivateGuard],
      },
      ...form(
        LIST.researchLines,
        {
          loadComponent: () => import("./content/forms/research-line.page"),
          resolve: { item: researchLineItemResolver, groupId: contentGroupIdResolver, methods: methodOptionsResolver },
        },
        "Contenidos - Agregar línea",
        { title: "Contenidos - Editar línea" },
      ),
      ...form(
        LIST.methods,
        {
          loadComponent: () => import("./content/forms/method.page"),
          resolve: { item: methodItemResolver, groupId: contentGroupIdResolver, software: softwareOptionsResolver },
        },
        "Contenidos - Agregar método",
        { title: "Contenidos - Editar método" },
      ),
      ...form(
        LIST.equipment,
        {
          loadComponent: () => import("./content/forms/equipment.page"),
          resolve: { item: equipmentItemResolver, groupId: contentGroupIdResolver },
        },
        "Contenidos - Agregar equipo",
        { title: "Contenidos - Editar equipo" },
      ),
      ...form(
        LIST.software,
        {
          loadComponent: () => import("./content/forms/software.page"),
          resolve: { item: softwareItemResolver, groupId: contentGroupIdResolver },
        },
        "Contenidos - Agregar software",
        { title: "Contenidos - Editar software" },
      ),

      {
        path: "**",
        loadComponent: () => import("@app/shared/not-found/not-found.page"),
        title: "Página no encontrada",
      },
    ],
  },
] satisfies Routes;
