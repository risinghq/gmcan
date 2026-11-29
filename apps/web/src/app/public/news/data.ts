import { Injectable, inject } from "@angular/core";
import { NewsService } from "@app/shared/services/news.service";
import type { NewsKindCode, PublicNewsListItem } from "@gmcan/contracts/public";
import { firstValueFrom } from "rxjs";

import { NEWS_PAGE_SIZE, type NewsQuery } from "./query";

export interface NewsListing {
  kind: NewsKindCode | null;
  items: PublicNewsListItem[];
  counts: Record<NewsKindCode, number>;
  page: number;
  pages: number;
}

@Injectable({ providedIn: "root" })
export class NewsListingService {
  private readonly newsService = inject(NewsService);

  async load({ kind, page }: NewsQuery): Promise<NewsListing> {
    const response = await firstValueFrom(
      this.newsService.listNews({
        newsKindCode: kind ?? undefined,
        sortBy: "publishedAt",
        sortOrder: "desc",
        page,
        pageSize: NEWS_PAGE_SIZE,
      }),
    );
    return {
      kind,
      items: response.items,
      counts: response.counts,
      page,
      pages: Math.ceil(response.total / NEWS_PAGE_SIZE),
    };
  }
}
