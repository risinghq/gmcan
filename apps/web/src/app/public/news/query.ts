import type { ParamMap } from "@angular/router";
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

export function readNewsQuery(params: ParamMap): NewsQuery {
  const kind = params.get("kind");
  const year = params.get("year");
  return {
    q: params.get("q") ?? "",
    kind: NEWS_KIND_CODES.find((code) => code === kind) ?? null,
    year: year && YEAR_PATTERN.test(year) ? year : null,
    page: pageNumber(params.get("page") ?? undefined),
  };
}
