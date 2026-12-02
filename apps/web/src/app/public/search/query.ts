export const SEARCH_GROUPS = ["publications", "projects", "members", "news"] as const;

export type SearchGroup = (typeof SEARCH_GROUPS)[number];

export function searchGroup(raw: string | null | undefined): SearchGroup | null {
  return SEARCH_GROUPS.find((group) => group === raw) ?? null;
}
