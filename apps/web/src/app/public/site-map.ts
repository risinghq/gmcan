import type { Languages } from "@app/shared/models/languages";

type SiteText = (typeof Languages)[number];

export type LabelKey = { [K in keyof SiteText]: SiteText[K] extends string ? K : never }[keyof SiteText];

export interface SiteLink {
  readonly path: string;
  readonly label: LabelKey;
  readonly fragment?: string;
  /** The link is active only on its own path, not on the paths below it. */
  readonly exact?: boolean;
}

export interface SiteSection {
  readonly label: LabelKey;
  readonly links: readonly SiteLink[];
}

export type NavItem = SiteLink | SiteSection;

export const ABOUT_SECTION: SiteSection = {
  label: "aboutUs",
  links: [
    { path: "/about", label: "who", exact: true },
    { path: "/about", label: "services", fragment: "servicios", exact: true },
    { path: "/about/facilities", label: "resources" },
  ],
};

export const RESEARCH_SECTION: SiteSection = {
  label: "research",
  links: [
    { path: "/about/research-lines", label: "linesInvestigation" },
    { path: "/about/methods", label: "methods" },
    { path: "/projects", label: "projects" },
    { path: "/about/future-work", label: "thesisTopics" },
  ],
};

export const MAIN_NAV: readonly NavItem[] = [
  ABOUT_SECTION,
  RESEARCH_SECTION,
  { path: "/members", label: "members" },
  { path: "/publications", label: "publications" },
  { path: "/news", label: "news" },
];

export const JOIN_LINK: SiteLink = { path: "/join-us", label: "join" };

export const LOGIN_LINK: SiteLink = { path: "/login", label: "login" };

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
