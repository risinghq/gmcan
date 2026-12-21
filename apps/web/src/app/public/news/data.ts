import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { NewsKindCode, PublicNewsListItem } from "@gmcan/contracts/public";
import { PublicNewsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { NEWS_PAGE_SIZE, type NewsQuery } from "./query";

export interface NewsListing {
  q: string;
  kind: NewsKindCode | null;
  year: string | null;
  years: string[];
  items: PublicNewsListItem[];
  counts: Record<NewsKindCode, number>;
  page: number;
  pages: number;
}

@Injectable({ providedIn: "root" })
export class NewsListingService {
  private readonly api = inject(ApiClient);

  async load({ q, kind, year, page }: NewsQuery): Promise<NewsListing> {
    const response = await firstValueFrom(
      this.api.call(PublicNewsApi.endpoints.list, {
        query: {
          q: q || undefined,
          newsKindCode: kind ?? undefined,
          year: year ?? undefined,
          sortBy: "publishedAt",
          sortOrder: "desc",
          page,
          pageSize: NEWS_PAGE_SIZE,
        },
      }),
    );
    return {
      q,
      kind,
      year,
      years: response.years,
      items: response.items,
      counts: response.counts,
      page,
      pages: Math.ceil(response.total / NEWS_PAGE_SIZE),
    };
  }
}
