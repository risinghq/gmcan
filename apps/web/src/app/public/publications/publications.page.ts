import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { Router } from "@angular/router";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { PageHeaderComponent } from "@app/public/components/page-header.component";
import { PublicationEntryComponent } from "@app/public/components/publication-entry.component";
import { WithNewsComponent } from "@app/public/components/with-news.component";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";
import { LookupService } from "@app/shared/services/lookup.service";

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
    WithNewsComponent,
  ],
  templateUrl: "./publications.page.html",
  styleUrl: "./publications.page.scss",
})
export default class PublicationsPage {
  private readonly router = inject(Router);
  private readonly lookup = inject(LookupService);
  protected readonly trail = [{ label: $localize`Publicaciones` }];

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
