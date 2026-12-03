export interface SiteLink {
  readonly path: string;
  readonly label: string;
  readonly fragment?: string;
  /** The link is active only on its own path, not on the paths below it. */
  readonly exact?: boolean;
}

export interface SiteSection {
  readonly label: string;
  readonly links: readonly SiteLink[];
}

export type NavItem = SiteLink | SiteSection;

const ABOUT_SECTION: SiteSection = {
  label: $localize`Nosotros`,
  links: [
    { path: "/about", label: $localize`Quiénes somos`, exact: true },
    { path: "/about", label: $localize`Servicios`, fragment: "servicios", exact: true },
    { path: "/about/facilities", label: $localize`Instalaciones y recursos` },
  ],
};

const RESEARCH_SECTION: SiteSection = {
  label: $localize`Investigación`,
  links: [
    { path: "/about/research-lines", label: $localize`Líneas de investigación` },
    { path: "/about/methods", label: $localize`Métodos` },
    { path: "/projects", label: $localize`Proyectos` },
    { path: "/about/future-work", label: $localize`Temas de tesis abiertos` },
  ],
};

export const MAIN_NAV: readonly NavItem[] = [
  ABOUT_SECTION,
  RESEARCH_SECTION,
  { path: "/members", label: $localize`Miembros` },
  { path: "/publications", label: $localize`Publicaciones` },
  { path: "/news", label: $localize`Noticias` },
];

export const JOIN_LINK: SiteLink = { path: "/join-us", label: $localize`Investiga con nosotros` };

export const LOGIN_LINK: SiteLink = { path: "/login", label: $localize`Acceso miembros` };

export function isSection(item: NavItem): item is SiteSection {
  return "links" in item;
}

/** A fragment link points into a page, so it is never the current page. */
export function linkMatches(link: SiteLink, path: string): boolean {
  if (link.fragment) return false;
  if (path === link.path) return true;
  return !link.exact && path.startsWith(`${link.path}/`);
}

export function sectionMatches(section: SiteSection, path: string): boolean {
  return section.links.some((link) => linkMatches(link, path));
}

export function sectionOf(path: string): SiteSection | undefined {
  return MAIN_NAV.filter(isSection).find((section) => sectionMatches(section, path));
}
