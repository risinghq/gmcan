import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { SeoService } from "@app/shared/services/seo.service";
import { SiteUrls } from "@app/shared/services/site-urls";

import { NewsArticleComponent } from "./article.component";
import type { NewsArticle } from "./data";
import { MoreNewsComponent } from "./more-news.component";
import { newsArticleData } from "./structured-data";

@Component({
  selector: "app-news-article-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, MoreNewsComponent, NewsArticleComponent],
  template: `
    @let article = news();
    <app-breadcrumb [trail]="trail" />
    <app-news-article [news]="article.item" [url]="url()" />
    @if (article.more.length) {
      <app-more-news [items]="article.more" [total]="article.total" />
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 24px var(--page-gutter) 64px;
      background: #ffffff;

      @media (min-width: 961px) {
        padding-bottom: 96px;
      }
    }

    :host > * {
      display: block;
      max-width: 720px;
    }

    app-news-article {
      margin-top: 24px;
    }

    app-more-news {
      margin-top: 64px;
    }
  `,
})
export default class NewsArticlePageComponent {
  private readonly seo = inject(SeoService);
  private readonly urls = inject(SiteUrls);

  readonly news = input.required<NewsArticle>();

  protected readonly trail = [{ label: $localize`Noticias`, link: "/news" }];
  protected readonly url = computed(() => this.urls.page(`news/${this.news().item.slug}`));

  constructor() {
    effect(() => {
      const { item } = this.news();
      this.seo.setDescription(item.summary);
      this.seo.setImage(item.asset);
      this.seo.setStructuredData(newsArticleData(item, this.urls));
    });
  }
}
