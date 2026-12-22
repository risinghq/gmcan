const ROOT = "/dashboard";

/** Every dashboard list. A list's form lives at `<list>/new` and `<list>/:id`. */
export const LIST = {
  home: ROOT,
  news: `${ROOT}/news`,
  newsCategories: `${ROOT}/news/categories`,
  members: `${ROOT}/members`,
  projects: `${ROOT}/projects`,
  fundingSources: `${ROOT}/projects/funding`,
  articles: `${ROOT}/articles`,
  journals: `${ROOT}/articles/journals`,
  theses: `${ROOT}/theses`,
  universities: `${ROOT}/theses/universities`,
  abstracts: `${ROOT}/abstracts`,
  events: `${ROOT}/abstracts/events`,
  content: `${ROOT}/content`,
  researchLines: `${ROOT}/content/lines`,
  methods: `${ROOT}/content/methods`,
  equipment: `${ROOT}/content/equipment`,
  software: `${ROOT}/content/software`,
  profile: `${ROOT}/profile`,
  myArticles: `${ROOT}/me/articles`,
  myTheses: `${ROOT}/me/theses`,
  myAbstracts: `${ROOT}/me/abstracts`,
} as const;

export const ANALYTICS_FORM = `${ROOT}/analytics`;
export const EMAIL_FORM = `${ROOT}/email`;
export const GROUP_FORM = `${ROOT}/content/group`;
export const ABOUT_FORM = `${ROOT}/content/about`;

export function newItem(list: string): string {
  return `${list}/new`;
}

export function item(list: string, id: number): string {
  return `${list}/${id}`;
}
