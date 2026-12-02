import type { ParamMap } from "@angular/router";
import { type NewsKindCode, NewsKindCodeSchema } from "@gmcan/contracts/public";

export const NEWS_PAGE_SIZE = 10;

export interface NewsQuery {
  kind: NewsKindCode | null;
  page: number;
}

export function readNewsQuery(params: ParamMap): NewsQuery {
  const kind = NewsKindCodeSchema.safeParse(params.get("kind"));
  const page = Number(params.get("page"));
  return { kind: kind.success ? kind.data : null, page: Number.isInteger(page) && page > 1 ? page : 1 };
}
