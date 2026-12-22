import type { IsActiveMatchOptions } from "@angular/router";
import type { IconName } from "@app/shared/components/icon/icons";
import type { Permission } from "@gmcan/contracts/admin";

import { ANALYTICS_FORM, EMAIL_FORM, LIST } from "../paths";

export interface NavLink {
  path: string;
  label: string;
  icon: IconName;
  capability?: Permission;
}

export interface NavSection {
  title?: string;
  links: NavLink[];
}

/** A link without a capability is shown to every signed-in member. */
export const DASHBOARD_NAV: NavSection[] = [
  {
    links: [
      { path: LIST.home, label: "Dashboard", icon: "layout-dashboard" },
      { path: LIST.news, label: "Noticias", icon: "news", capability: "news.write" },
      { path: LIST.members, label: "Miembros", icon: "users", capability: "members.read" },
      { path: LIST.projects, label: "Proyectos", icon: "briefcase", capability: "projects.write" },
    ],
  },
  {
    title: "Publicaciones",
    links: [
      { path: LIST.articles, label: "Artículos", icon: "article", capability: "publications.write" },
      { path: LIST.theses, label: "Tesis", icon: "school", capability: "publications.write" },
      {
        path: LIST.abstracts,
        label: "Resúmenes en eventos",
        icon: "calendar-event",
        capability: "publications.write",
      },
    ],
  },
  {
    title: "Mi perfil",
    links: [
      { path: LIST.profile, label: "Mi información personal", icon: "user" },
      { path: LIST.myArticles, label: "Mis artículos", icon: "article" },
      { path: LIST.myTheses, label: "Mis tesis", icon: "school" },
      { path: LIST.myAbstracts, label: "Mis resúmenes en eventos", icon: "calendar-event" },
    ],
  },
  {
    links: [
      { path: LIST.content, label: "Contenidos", icon: "file-description", capability: "content.write" },
      { path: ANALYTICS_FORM, label: "Visitas del sitio", icon: "chart-bar", capability: "analytics.write" },
      { path: EMAIL_FORM, label: "Correo de solicitudes", icon: "inbox", capability: "email.write" },
    ],
  },
];

const IGNORED = { queryParams: "ignored", fragment: "ignored", matrixParams: "ignored" } as const;
const HOME_MATCH: IsActiveMatchOptions = { ...IGNORED, paths: "exact" };
const LIST_MATCH: IsActiveMatchOptions = { ...IGNORED, paths: "subset" };

/** A list link stays active on its filtered views and on its forms; the home link only on itself. */
export function activeMatch(path: string): IsActiveMatchOptions {
  return path === LIST.home ? HOME_MATCH : LIST_MATCH;
}

/** A section left with no link the member may open is dropped. */
export function visibleNav(nav: NavSection[], can: (capability: Permission) => boolean): NavSection[] {
  return nav
    .map((section) => ({
      ...section,
      links: section.links.filter((link) => !link.capability || can(link.capability)),
    }))
    .filter((section) => section.links.length > 0);
}
