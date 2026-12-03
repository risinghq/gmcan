import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { WithNewsComponent } from "@app/public/components/with-news.component";
import { SeoService } from "@app/shared/services/seo.service";
import { SiteUrls } from "@app/shared/services/site-urls";
import type { PublicNewsDetail } from "@gmcan/contracts/public";

import { NewsArticleComponent } from "./article.component";
import { newsArticleData } from "./structured-data";

@Component({
  selector: "app-news-article-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, NewsArticleComponent, WithNewsComponent],
  template: `
    <app-breadcrumb [trail]="trail" />
    <app-with-news [exclude]="news().slug">
      <app-news-article [news]="news()" [url]="url()" />
    </app-with-news>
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

    app-with-news {
      margin-top: 24px;
    }

    app-news-article {
      max-width: 720px;
    }
  `,
})
export default class NewsArticlePage {
  private readonly seo = inject(SeoService);
  private readonly urls = inject(SiteUrls);

  readonly news = input.required<PublicNewsDetail>();

  protected readonly trail = [{ label: $localize`Noticias`, link: "/news" }];
  protected readonly url = computed(() => this.urls.page(`news/${this.news().slug}`));

  constructor() {
    effect(() => {
      const item = this.news();
      this.seo.setDescription(item.summary);
      this.seo.setImage(item.asset);
      this.seo.setStructuredData(newsArticleData(item, this.urls));
    });
  }
}
