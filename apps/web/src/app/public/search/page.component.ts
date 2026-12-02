import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { Router } from "@angular/router";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { type TabLink, TabLinksComponent } from "@app/shared/components/tab-links.component";
import { SessionService } from "@app/shared/services/session.service";
import type { GlobalSearchResults } from "@gmcan/contracts/public";

import { SearchHitComponent } from "./hit.component";
import { SearchHits } from "./hits";
import { SEARCH_GROUPS, searchGroup } from "./query";
import { SearchFormComponent } from "./search-form.component";

@Component({
  selector: "app-search-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, SearchFormComponent, SearchHitComponent, TabLinksComponent],
  template: `
    @let text = language().searchText;
    <app-breadcrumb [trail]="[{ label: text.title }]" />
    <h1>{{ text.title }}</h1>
    <app-search-form [query]="query()" (search)="open($event)" />
    @if (query()) {
      <p role="status">
        {{ status() }} <b>«{{ query() }}»</b>
      </p>
    }
    @if (hits().length) {
      <app-tab-links [label]="text.groups" [tabs]="tabs()" />
      <ol>
        @for (hit of shown(); track hit.key) {
          <li><app-search-hit [hit]="hit" [query]="query()" /></li>
        }
      </ol>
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
  `,
})
export default class SearchPageComponent {
  private readonly router = inject(Router);
  private readonly searchHits = inject(SearchHits);

  readonly search = input.required<GlobalSearchResults>();
  readonly q = input<string>();
  readonly type = input<string>();

  protected readonly language = inject(SessionService).language;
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
    return group ? this.hits().filter((hit) => hit.group === group) : this.hits();
  });

  protected readonly status = computed(() => {
    const count = this.hits().length;
    const { locale, searchText } = this.language();
    if (!count) return searchText.none;
    const found = new Intl.PluralRules(locale).select(count) === "one" ? searchText.found.one : searchText.found.other;
    return `${count} ${found}`;
  });

  protected readonly tabs = computed<TabLink[]>(() => {
    const text = this.language();
    const group = this.group();
    const all: TabLink = {
      label: `${text.searchText.all} (${this.hits().length})`,
      queryParams: { type: null },
      current: !group,
    };
    const groups = this.counts()
      .filter((entry) => entry.count)
      .map((entry) => ({
        label: `${text[entry.group]} (${entry.count})`,
        queryParams: { type: entry.group },
        current: entry.group === group,
      }));

    return [all, ...groups];
  });

  protected open(query: string): void {
    void this.router.navigate([], { queryParams: { q: query || null, type: null } });
  }
}
