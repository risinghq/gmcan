import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { Router } from "@angular/router";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";
import { type TabLink, TabLinksComponent } from "@app/shared/components/tab-links.component";
import { pageNumber, paginate } from "@app/shared/utils/paginate";
import type { GlobalSearchResults } from "@gmcan/contracts/public";

import { SearchHitComponent } from "./hit.component";
import { SearchHits } from "./hits";
import { SEARCH_GROUPS, type SearchGroup, searchGroup } from "./query";
import { SearchFormComponent } from "./search-form.component";

const PAGE_SIZE = 10;

const GROUP_LABEL: Record<SearchGroup, string> = {
  publications: $localize`Publicaciones`,
  projects: $localize`Proyectos`,
  members: $localize`Miembros`,
  news: $localize`Noticias`,
};

@Component({
  selector: "app-search-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, PaginationComponent, SearchFormComponent, SearchHitComponent, TabLinksComponent],
  templateUrl: "./search.page.html",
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
      max-width: 820px;
    }

    h1 {
      margin: 24px 0 0;
      font-size: clamp(30px, 3.6vw, 44px);
      font-weight: 600;
      line-height: 1.15;
      color: var(--ink);
    }

    app-search-form {
      margin-top: 24px;
    }

    p {
      margin: 24px 0 0;
      font-size: 16px;
      color: var(--text-2);
    }

    b {
      font-weight: 600;
      color: var(--ink);
    }

    app-tab-links {
      margin-top: 12px;
    }

    ol {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      padding: 22px 0;
      border-bottom: 1px solid var(--rule);
    }

    app-pagination {
      margin-top: 32px;
    }
  `,
})
export default class SearchPage {
  private readonly router = inject(Router);
  private readonly searchHits = inject(SearchHits);

  readonly search = input.required<GlobalSearchResults>();
  readonly q = input<string>();
  readonly type = input<string>();
  readonly page = input<string>();

  protected readonly trail = [{ label: $localize`Búsqueda` }];
  protected readonly query = computed(() => this.q()?.trim() ?? "");
  protected readonly hits = computed(() => this.searchHits.build(this.search()));

  private readonly counts = computed(() => {
    const hits = this.hits();
    return SEARCH_GROUPS.map((group) => ({ group, count: hits.filter((hit) => hit.group === group).length }));
  });

  private readonly group = computed(() => {
    const group = searchGroup(this.type());
    return this.counts().some((entry) => entry.group === group && entry.count) ? group : null;
  });

  protected readonly shown = computed(() => {
    const group = this.group();
    const hits = group ? this.hits().filter((hit) => hit.group === group) : this.hits();
    return paginate(hits, pageNumber(this.page()), PAGE_SIZE);
  });

  protected readonly tabs = computed<TabLink[]>(() => {
    const group = this.group();
    const all: TabLink = {
      label: `${$localize`:all search results:Todo`} (${this.hits().length})`,
      queryParams: { type: null, page: null },
      current: !group,
    };
    const groups = this.counts()
      .filter((entry) => entry.count)
      .map((entry) => ({
        label: `${GROUP_LABEL[entry.group]} (${entry.count})`,
        queryParams: { type: entry.group, page: null },
        current: entry.group === group,
      }));

    return [all, ...groups];
  });

  protected open(query: string): void {
    void this.router.navigate([], { queryParams: { q: query || null, type: null } });
  }
}
