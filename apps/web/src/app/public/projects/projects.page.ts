import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { Router } from "@angular/router";
import { PageHeaderComponent } from "@app/public/components/page-header.component";
import { SearchFieldComponent } from "@app/public/components/search-field.component";
import { type TabLink, TabLinksComponent } from "@app/shared/components/tab-links.component";

import { type ProjectsData, searchProjects } from "./data";
import { ProjectEntryComponent } from "./entry.component";
import { PROJECT_STATUSES, projectStatus } from "./status";

@Component({
  selector: "app-projects-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, ProjectEntryComponent, SearchFieldComponent, TabLinksComponent],
  template: `
    <app-page-header i18n-heading heading="Proyectos" [lead]="projects().lead" />
    <app-tab-links i18n-label label="Estado del proyecto" [tabs]="tabs()" />
    <app-search-field
      i18n-label
      label="Buscar por título, línea o integrante"
      i18n-placeholder
      placeholder="Ej.: grafeno, Rojas"
      [q]="query()"
      (search)="navigate($event)"
    />
    @if (shown().length) {
      <ul>
        @for (project of shown(); track project.id) {
          <li><app-project-entry [project]="project" /></li>
        }
      </ul>
    } @else if (query()) {
      <p class="empty" aria-live="polite" i18n>Ningún proyecto de esta lista coincide con la búsqueda.</p>
    } @else {
      @if (current() === "active") {
        <p class="empty" i18n>No hay proyectos en ejecución.</p>
      } @else {
        <p class="empty" i18n>Aún no hay proyectos concluidos.</p>
      }
    }
  `,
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

  private readonly router = inject(Router);

  protected readonly current = computed(() => projectStatus(this.status()));
  protected readonly query = computed(() => this.q()?.trim() ?? "");
  private readonly found = computed(() => ({
    active: searchProjects(this.projects().projects.active, this.query()),
    finished: searchProjects(this.projects().projects.finished, this.query()),
  }));
  protected readonly shown = computed(() => this.found()[this.current()]);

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
      queryParams: { q: q || null },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  }
}
