import { SlicePipe } from "@angular/common";
import { Component, computed, inject, input, ChangeDetectionStrategy } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { NewsMetaComponent } from "@app/shared/components/news-meta.component";
import { NewsService } from "@app/shared/services/news.service";
import { SessionService } from "@app/shared/services/session.service";
import { dateText, parseLocalDate } from "@app/shared/utils/date";
import type { PublicNewsListItem } from "@gmcan/contracts/public";

type NewsDisplay = PublicNewsListItem & {
  newsTypeNameLabel: string;
  publishedAtLabel: string;
  authorNameLabel: string;
};

@Component({
  selector: "app-news",
  templateUrl: "./news.component.html",
  styleUrl: "./news.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SlicePipe, RouterLink, NewsMetaComponent],
})
export default class NewsComponent {
  newsService = inject(NewsService);
  private session = inject(SessionService);

  /** The news item the page shows, left out of the list. */
  readonly current = input<string>();
  readonly language = this.session.language;
  private readonly newsResponse = toSignal(
    this.newsService.listNews({
      sortBy: "publishedAt",
      sortOrder: "desc",
      page: 1,
      pageSize: 30,
    }),
  );
  readonly vm = computed(() => {
    const response = this.newsResponse();
    const locale = this.language().locale;
    if (!response) {
      return { featuredNews: null as NewsDisplay | null, newsItems: [] as NewsDisplay[] };
    }

    const enriched = response.items
      .filter((n) => n.slug !== this.current())
      .toSorted((a, b) => {
        const left = parseLocalDate(a.publishedAt)?.getTime() ?? 0;
        const right = parseLocalDate(b.publishedAt)?.getTime() ?? 0;
        return right - left;
      })
      .map((n): NewsDisplay =>
        Object.assign({}, n, {
          newsTypeNameLabel: n.newsKindName,
          publishedAtLabel: dateText(n.publishedAt, "longDate", locale),
          authorNameLabel: n.authorName,
        }),
      );

    return {
      featuredNews: enriched[0] ?? null,
      newsItems: enriched.slice(1),
    };
  });
  readonly title = computed(() => (this.current() ? this.language().moreNews : this.language().news));
}
