import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { Router } from "@angular/router";
import { PageHeaderComponent } from "@app/public/components/page-header.component";
import { SearchFieldComponent } from "@app/public/components/search-field.component";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";
import { type TabLink, TabLinksComponent } from "@app/shared/components/tab-links.component";
import { pageNumber, paginate } from "@app/shared/utils/paginate";

import { type ProjectsData, searchProjects } from "./data";
import { ProjectEntryComponent } from "./entry.component";
import { PROJECT_STATUSES, projectStatus } from "./status";

const PAGE_SIZE = 5;

@Component({
  selector: "app-projects-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, PaginationComponent, ProjectEntryComponent, SearchFieldComponent, TabLinksComponent],
  templateUrl: "./projects.page.html",
  styles: `
    :host {
      display: block;
      max-width: 820px;
    }

    app-page-header {
      padding-bottom: 0;
      border-bottom: 0;
    }

    app-tab-links {
      margin-top: 32px;
    }

    app-search-field {
      margin-top: 24px;
    }

    app-pagination {
      display: block;
      margin-top: 32px;
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .empty {
      margin: 28px 0 0;
      font-size: 16px;
      color: var(--text-3);
    }
  `,
})
export default class ProjectsPage {
  readonly projects = input.required<ProjectsData>();
  readonly status = input<string>();
  readonly q = input<string>();
  readonly page = input<string>();

  private readonly router = inject(Router);

  protected readonly current = computed(() => projectStatus(this.status()));
  protected readonly query = computed(() => this.q()?.trim() ?? "");
  private readonly found = computed(() => ({
    active: searchProjects(this.projects().projects.active, this.query()),
    finished: searchProjects(this.projects().projects.finished, this.query()),
  }));
  protected readonly shown = computed(() => paginate(this.found()[this.current()], pageNumber(this.page()), PAGE_SIZE));

  protected readonly tabs = computed((): TabLink[] => {
    const tabs = { active: $localize`En ejecución`, finished: $localize`Concluidos` };
    return PROJECT_STATUSES.map((status) => ({
      label: `${tabs[status]} (${this.found()[status].length})`,
      queryParams: { status: status === "active" ? null : status, q: this.query() || null },
      current: status === this.current(),
    }));
  });

  protected navigate(q: string): void {
    void this.router.navigate([], {
      queryParams: { q: q || null, page: null },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  }
}
