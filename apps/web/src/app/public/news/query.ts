import type { ParamMap } from "@angular/router";
import { pageNumber } from "@app/shared/utils/paginate";
import { type NewsKindCode, NewsKindCodeSchema, NewsYearSchema } from "@gmcan/contracts/public";

export const NEWS_PAGE_SIZE = 10;

export interface NewsQuery {
  q: string;
  kind: NewsKindCode | null;
  year: string | null;
  page: number;
}

export function readNewsQuery(params: ParamMap): NewsQuery {
  return {
    q: params.get("q") ?? "",
    kind: NewsKindCodeSchema.safeParse(params.get("kind")).data ?? null,
    year: NewsYearSchema.safeParse(params.get("year")).data ?? null,
    page: pageNumber(params.get("page") ?? undefined),
  };
}
