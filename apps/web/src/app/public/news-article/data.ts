import { Injectable, inject } from "@angular/core";
import { NewsService } from "@app/shared/services/news.service";
import type { PublicNewsDetail, PublicNewsListItem } from "@gmcan/contracts/public";
import { firstValueFrom } from "rxjs";

const MORE_NEWS = 3;

export interface NewsArticle {
  item: PublicNewsDetail;
  more: PublicNewsListItem[];
  total: number;
}

@Injectable({ providedIn: "root" })
export class NewsArticleService {
  private readonly newsService = inject(NewsService);

  async load(slug: string): Promise<NewsArticle> {
    const [item, latest] = await Promise.all([
      firstValueFrom(this.newsService.getNews(slug)),
      firstValueFrom(
        this.newsService.listNews({ sortBy: "publishedAt", sortOrder: "desc", page: 1, pageSize: MORE_NEWS + 1 }),
      ),
    ]);

    if (!item) {
      throw new Error(`News ${slug} not found`);
    }

    const more = latest.items.filter((news) => news.slug !== slug).slice(0, MORE_NEWS);
    return { item, more, total: latest.total };
  }
}
