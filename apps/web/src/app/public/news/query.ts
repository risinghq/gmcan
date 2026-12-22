import { pageNumber } from "@app/shared/utils/paginate";
import { NEWS_KIND_CODES, YEAR_PATTERN } from "@gmcan/contracts/codes";
import type { NewsKindCode } from "@gmcan/contracts/public";

export const NEWS_PAGE_SIZE = 10;

export interface NewsQuery {
  q: string;
  kind: NewsKindCode | null;
  year: string | null;
  page: number;
}

export function readNewsQuery(raw: { q?: string; kind?: string; year?: string; page?: string }): NewsQuery {
  return {
    q: raw.q ?? "",
    kind: NEWS_KIND_CODES.find((code) => code === raw.kind) ?? null,
    year: raw.year && YEAR_PATTERN.test(raw.year) ? raw.year : null,
    page: pageNumber(raw.page),
  };
}
