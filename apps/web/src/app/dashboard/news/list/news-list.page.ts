import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { PersonComponent } from "@app/dashboard/components/person.component";
import { StatusChipComponent, type StatusTone } from "@app/dashboard/components/status-chip.component";
import { PAGE_SIZE } from "@app/dashboard/lists/list-table";
import {
  type SortState,
  type Sortable,
  SortHeaderComponent,
  nextSort,
} from "@app/dashboard/lists/sort-header.component";
import { urlPage } from "@app/dashboard/lists/url-page";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import { dateText } from "@app/shared/utils/date";
import { type AdminNewsListItem, AdminNewsSortBySchema } from "@gmcan/contracts/admin";
import { NewsKindCodeSchema, NewsStatusCodeSchema } from "@gmcan/contracts/public";
import { AdminNewsApi } from "@gmcan/contracts/routes";
import { switchMap } from "rxjs";

import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST, item, newItem } from "../../paths";

const STATUS_TONES: Record<AdminNewsListItem["statusCode"], StatusTone> = {
  published: "ready",
  draft: "draft",
  archived: "muted",
};

const STATUS_LABELS: Record<AdminNewsListItem["statusCode"], string> = {
  published: "Publicado",
  draft: "Borrador",
  archived: "Archivado",
};

interface NewsRow {
  id: number;
  title: string;
  publishedAtLabel: string;
  categoryName: string | null;
  authorName: string;
  authorPhotoUrl: string | null;
  statusTone: StatusTone;
  statusLabel: string;
}

function toRow(news: AdminNewsListItem): NewsRow {
  return {
    id: news.id,
    title: news.title,
    publishedAtLabel: dateText(news.publishedAt, "mediumDate", "es"),
    categoryName: news.categoryName,
    authorName: news.authorName,
    authorPhotoUrl: news.authorPhotoUrl,
    statusTone: STATUS_TONES[news.statusCode],
    statusLabel: STATUS_LABELS[news.statusCode],
  };
}

function selected(event: Event): string {
  return (event.target as HTMLSelectElement).value;
}

/** The API pages and orders the news, so this list asks for one page at a time. */
@Component({
  selector: "app-news-list",
  templateUrl: "./news-list.page.html",
  styleUrl: "./news-list.page.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListToolbarComponent,
    StatusChipComponent,
    EmptyListComponent,
    PersonComponent,
    TabLinksComponent,
    SortHeaderComponent,
    PaginationComponent,
  ],
})
export default class NewsListPage implements Sortable {
  private readonly api = inject(ApiClient);
  private readonly router = inject(Router);
  protected readonly page = urlPage();

  protected readonly tabs = sectionTabs(SECTIONS.news, LIST.news);
  private readonly lookup = inject(LookupService);
  protected readonly newsTypes = computed(() => this.lookup.newsKinds());

  private readonly search = signal("");
  private readonly status = signal("");
  private readonly newsType = signal("");
  private readonly year = signal("");
  readonly order = signal<SortState | null>(null);

  protected readonly filtering = computed(() =>
    [this.search(), this.status(), this.newsType(), this.year()].some((filter) => filter !== ""),
  );

  private readonly query = computed(() => {
    const sort = this.order();
    return {
      q: this.search() || undefined,
      statusCode: NewsStatusCodeSchema.safeParse(this.status()).data,
      newsKindCode: NewsKindCodeSchema.safeParse(this.newsType()).data,
      year: this.year() || undefined,
      sortBy: AdminNewsSortBySchema.safeParse(sort?.column).data ?? "publishedAt",
      sortOrder: sort?.direction ?? "desc",
      page: this.page.current(),
      pageSize: PAGE_SIZE,
    };
  });

  private readonly response = toSignal(
    toObservable(this.query).pipe(switchMap((query) => this.api.call(AdminNewsApi.endpoints.list, { query }))),
  );

  protected readonly rows = computed(() => this.response()?.items.map(toRow) ?? null);
  protected readonly years = computed(() => this.response()?.years ?? []);
  protected readonly pages = computed(() => Math.max(1, Math.ceil((this.response()?.total ?? 0) / PAGE_SIZE)));

  sortBy(column: string): void {
    this.order.update((current) => nextSort(current, column));
    this.page.reset();
  }

  protected onSearch(text: string): void {
    this.search.set(text.trim());
    this.page.reset();
  }

  protected onStatus(event: Event): void {
    this.status.set(selected(event));
    this.page.reset();
  }

  protected onNewsType(event: Event): void {
    this.newsType.set(selected(event));
    this.page.reset();
  }

  protected onYear(event: Event): void {
    this.year.set(selected(event));
    this.page.reset();
  }

  protected addNews(): void {
    this.router.navigateByUrl(newItem(LIST.news));
  }

  protected editNews(id: number): void {
    this.router.navigateByUrl(item(LIST.news, id));
  }
}
