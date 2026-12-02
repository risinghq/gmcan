import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { Router } from "@angular/router";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { PageHeaderComponent } from "@app/public/components/page-header.component";
import { PaginationComponent } from "@app/public/components/pagination.component";
import { PublicationEntryComponent } from "@app/public/components/publication-entry.component";
import { LookupService } from "@app/shared/services/lookup.service";
import { SessionService } from "@app/shared/services/session.service";

import type { PublicationsData } from "./data";
import { PublicationFiltersComponent } from "./filters.component";
import { KindTabsComponent } from "./kind-tabs.component";
import { readQuery, selectPublications } from "./query";

@Component({
  selector: "app-publications-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BreadcrumbComponent,
    KindTabsComponent,
    PageHeaderComponent,
    PaginationComponent,
    PublicationEntryComponent,
    PublicationFiltersComponent,
  ],
  template: `
    @let text = language().publicationsText;
    @let current = query();
    @let found = view();
    <app-breadcrumb [trail]="[{ label: language().publications }]" />
    <app-page-header [heading]="language().publications" [lead]="publications().intro" />
    <app-kind-tabs [active]="current.type" [counts]="found.counts" />
    <app-publication-filters
      [q]="current.q"
      [lineId]="current.line"
      [year]="current.year"
      [lines]="lines()"
      [years]="found.years"
      (search)="navigate({ q: $event || null })"
      (line)="navigate({ line: $event || null })"
    />
    @if (found.total) {
      <p class="count" aria-live="polite">
        {{ text.showing }} {{ found.first }}–{{ found.last }} {{ text.of }} {{ found.total }}
      </p>
      <ol>
        @for (pub of found.items; track pub.id) {
          <li><app-publication-entry [publication]="pub" /></li>
        }
      </ol>
      @if (found.pages > 1) {
        <app-pagination [page]="found.page" [pages]="found.pages" />
      }
    } @else {
      <p class="count" aria-live="polite">{{ text.empty }}</p>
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
      max-width: 900px;
    }

    app-page-header {
      margin-top: 32px;
      padding-bottom: 0;
      border-bottom: 0;
    }

    app-kind-tabs {
      display: block;
      margin-top: 32px;
    }

    app-publication-filters {
      margin-top: 24px;
    }

    .count {
      margin: 28px 0 0;
      font-size: 14px;
      font-variant-numeric: tabular-nums;
      color: var(--text-3);
    }

    ol {
      margin: 12px 0 0;
      padding: 0;
      border-top: 1px solid var(--rule);
      list-style: none;
    }

    app-pagination {
      display: block;
      margin-top: 32px;
    }
  `,
})
export default class PublicationsPageComponent {
  private readonly router = inject(Router);
  private readonly lookup = inject(LookupService);
  protected readonly language = inject(SessionService).language;

  readonly publications = input.required<PublicationsData>();
  readonly type = input<string>();
  readonly q = input<string>();
  readonly line = input<string>();
  readonly year = input<string>();
  readonly page = input<string>();

  protected readonly lines = computed(() => this.lookup.researchLines());
  protected readonly query = computed(() =>
    readQuery({ type: this.type(), q: this.q(), line: this.line(), year: this.year(), page: this.page() }),
  );
  protected readonly view = computed(() => selectPublications(this.publications().publications, this.query()));

  protected navigate(change: Record<string, string | null>): void {
    void this.router.navigate([], {
      queryParams: { ...change, page: null },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  }
}
