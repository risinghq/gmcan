import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";

import type { NewsListing } from "./data";
import { NewsEntryComponent } from "./entry.component";
import { NewsFiltersComponent } from "./filters.component";
import { NewsKindChipsComponent } from "./kind-chips.component";

@Component({
  selector: "app-news-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, NewsEntryComponent, NewsFiltersComponent, NewsKindChipsComponent, PaginationComponent],
  template: `
    @let listing = news();
    <app-breadcrumb [trail]="trail" />
    <h1 i18n>Noticias</h1>
    <app-news-filters [q]="listing.q" [year]="listing.year" [years]="listing.years" />
    <app-news-kind-chips [active]="listing.kind" [counts]="listing.counts" />
    @if (listing.items.length) {
      <ol>
        @for (item of listing.items; track item.id) {
          <li><app-news-entry [news]="item" /></li>
        }
      </ol>
      @if (listing.pages > 1) {
        <app-pagination [page]="listing.page" [pages]="listing.pages" />
      }
    } @else if (listing.q || listing.year) {
      <p class="empty" aria-live="polite" i18n>Ninguna noticia coincide con la búsqueda.</p>
    } @else {
      <p class="empty" i18n>No hay noticias en esta categoría.</p>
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
      max-width: 820px;
    }

    h1 {
      margin: 24px 0 0;
      font-size: clamp(30px, 3.6vw, 44px);
      font-weight: 600;
      line-height: 1.15;
      color: var(--ink);
    }

    app-news-filters {
      margin-top: 24px;
    }

    app-news-kind-chips {
      display: block;
      margin-top: 24px;
    }

    ol {
      margin: 24px 0 0;
      padding: 0;
      border-top: 1px solid var(--rule);
      list-style: none;
    }

    app-pagination {
      display: block;
      margin-top: 32px;
    }

    .empty {
      margin: 28px 0 0;
      font-size: 16px;
      color: var(--text-3);
    }
  `,
})
export default class NewsPage {
  protected readonly trail = [{ label: $localize`Noticias` }];

  readonly news = input.required<NewsListing>();
}
