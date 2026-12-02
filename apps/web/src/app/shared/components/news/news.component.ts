import { Component, computed, inject, ChangeDetectionStrategy } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NewsItemComponent } from "@app/shared/components/news-item.component";
import { NewsService } from "@app/shared/services/news.service";
import { SessionService } from "@app/shared/services/session.service";
import { parseLocalDate } from "@app/shared/utils/date";

@Component({
  selector: "app-news",
  templateUrl: "./news.component.html",
  styleUrl: "./news.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NewsItemComponent],
})
export default class NewsComponent {
  private readonly newsService = inject(NewsService);
  private readonly session = inject(SessionService);

  readonly language = this.session.language;
  private readonly newsResponse = toSignal(
    this.newsService.listNews({
      sortBy: "publishedAt",
      sortOrder: "desc",
      page: 1,
      pageSize: 30,
    }),
  );
  /** The newest item, shown featured, then at most ten more. */
  readonly items = computed(() =>
    (this.newsResponse()?.items ?? [])
      .toSorted(
        (a, b) => (parseLocalDate(b.publishedAt)?.getTime() ?? 0) - (parseLocalDate(a.publishedAt)?.getTime() ?? 0),
      )
      .slice(0, 11),
  );
}
