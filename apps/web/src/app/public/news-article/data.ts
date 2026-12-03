import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { PublicNewsDetail, PublicNewsListItem } from "@gmcan/contracts/public";
import { PublicNewsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

const MORE_NEWS = 3;

export interface NewsArticle {
  item: PublicNewsDetail;
  more: PublicNewsListItem[];
  total: number;
}

@Injectable({ providedIn: "root" })
export class NewsArticleService {
  private readonly api = inject(ApiClient);

  async load(slug: string): Promise<NewsArticle> {
    const [item, latest] = await Promise.all([
      firstValueFrom(this.api.call(PublicNewsApi.endpoints.get, { params: { slug } })),
      firstValueFrom(
        this.api.call(PublicNewsApi.endpoints.list, {
          query: { sortBy: "publishedAt", sortOrder: "desc", page: 1, pageSize: MORE_NEWS + 1 },
        }),
      ),
    ]);

    if (!item) {
      throw new Error(`News ${slug} not found`);
    }

    const more = latest.items.filter((news) => news.slug !== slug).slice(0, MORE_NEWS);
    return { item, more, total: latest.total };
  }
}
