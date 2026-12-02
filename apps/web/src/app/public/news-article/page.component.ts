import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { BreadcrumbComponent } from "@app/shared/components/breadcrumb.component";
import { GLOBAL } from "@app/shared/services/global";
import { SeoService } from "@app/shared/services/seo.service";
import { SessionService } from "@app/shared/services/session.service";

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
    <app-breadcrumb [trail]="[{ label: language().news, link: '/news' }]" />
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

  readonly news = input.required<NewsArticle>();

  protected readonly language = inject(SessionService).language;
  protected readonly url = computed(() => GLOBAL.app(`news/${this.news().item.slug}`));

  constructor() {
    effect(() => {
      const { item } = this.news();
      this.seo.setDescription(item.summary);
      this.seo.setImage(item.asset);
      this.seo.setStructuredData(newsArticleData(item, this.url()));
    });
  }
}
