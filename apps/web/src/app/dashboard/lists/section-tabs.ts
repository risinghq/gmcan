import type { TabLink } from "@app/shared/components/tab-links.component";

import { LIST } from "../paths";

interface Section {
  label: string;
  path: string;
}

/** A nav entry whose lists share one tab row. Each list is its own route, so a tab is a full path. */
export const SECTIONS = {
  news: [
    { label: "Noticias", path: LIST.news },
    { label: "Categorías", path: LIST.newsCategories },
  ],
  articles: [
    { label: "Artículos", path: LIST.articles },
    { label: "Revistas", path: LIST.journals },
  ],
  theses: [
    { label: "Tesis", path: LIST.theses },
    { label: "Universidades", path: LIST.universities },
  ],
  abstracts: [
    { label: "Resúmenes", path: LIST.abstracts },
    { label: "Eventos", path: LIST.events },
  ],
} as const satisfies Record<string, readonly Section[]>;

export function sectionTabs(sections: readonly Section[], current: string): TabLink[] {
  return sections.map(({ label, path }) => ({ label, path, current: path === current }));
}
