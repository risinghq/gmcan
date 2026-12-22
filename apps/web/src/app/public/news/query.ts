import { pageNumber } from "@app/shared/utils/paginate";
import { YEAR_PATTERN } from "@gmcan/contracts/codes";

export const NEWS_PAGE_SIZE = 10;

export interface NewsQuery {
  q: string;
  /** The id of the category. */
  kind: number | null;
  year: string | null;
  page: number;
}

export function readNewsQuery(raw: { q?: string; kind?: string; year?: string; page?: string }): NewsQuery {
  return {
    q: raw.q ?? "",
    kind: raw.kind && /^[1-9]\d*$/.test(raw.kind) ? Number(raw.kind) : null,
    year: raw.year && YEAR_PATTERN.test(raw.year) ? raw.year : null,
    page: pageNumber(raw.page),
  };
}
