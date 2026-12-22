import type { Site } from "./language";

export interface NavLink {
  label: string;
  /** The Spanish path. `href` adds the language and the fragment. */
  path: string;
  href: string;
  current: boolean;
}

export interface NavSection {
  label: string;
  links: NavLink[];
  current: boolean;
}

export interface SiteNav {
  home: NavLink;
  main: (NavLink | NavSection)[];
  join: NavLink;
  login: NavLink;
}

/** The site's own navigation, with the entry of the current Spanish path marked. */
export function siteNav({ t, href }: Site, here: string): SiteNav {
  const link = (path: string, label: string, { exact = false, fragment = "" } = {}): NavLink => ({
    label,
    path,
    href: href(path) + fragment,
    // A fragment link points into a page, so it is never the current page.
    current: !fragment && (here === path || (!exact && here.startsWith(`${path}/`))),
  });
  const section = (label: string, links: NavLink[]): NavSection => ({
    label,
    links,
    current: links.some((each) => each.current),
  });

  return {
    home: link("/", t("Inicio", "Home"), { exact: true }),
    main: [
      section(t("Nosotros", "About"), [
        link("/about", t("Quiénes somos", "Who we are"), { exact: true }),
        link("/about", t("Servicios", "Services"), { fragment: "#servicios" }),
        link("/about/facilities", t("Instalaciones y recursos", "Facilities and resources")),
      ]),
      section(t("Investigación", "Research"), [
        link("/about/research-lines", t("Líneas de investigación", "Research lines")),
        link("/about/methods", t("Métodos", "Methods")),
        link("/projects", t("Proyectos", "Projects")),
        link("/about/future-work", t("Temas de tesis abiertos", "Open thesis topics")),
      ]),
      link("/members", t("Miembros", "Members")),
      link("/publications", t("Publicaciones", "Publications")),
      link("/news", t("Noticias", "News")),
    ],
    join: link("/join-us", t("Investiga con nosotros", "Work with us")),
    login: link("/login", t("Acceso miembros", "Member sign-in")),
  };
}

export function isSection(item: NavLink | NavSection): item is NavSection {
  return "links" in item;
}
