import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { PageHeaderComponent } from "@app/public/components/page-header.component";
import { type TabLink, TabLinksComponent } from "@app/shared/components/tab-links.component";

import type { ProjectsData } from "./data";
import { ProjectEntryComponent } from "./entry.component";
import { PROJECT_STATUSES, projectStatus } from "./status";

@Component({
  selector: "app-projects-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, ProjectEntryComponent, TabLinksComponent],
  template: `
    <app-page-header i18n-heading heading="Proyectos" [lead]="projects().lead" />
    <app-tab-links i18n-label label="Estado del proyecto" [tabs]="tabs()" />
    @if (shown().length) {
      <ul>
        @for (project of shown(); track project.id) {
          <li><app-project-entry [project]="project" /></li>
        }
      </ul>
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
export default class ProjectsPageComponent {
  readonly projects = input.required<ProjectsData>();
  readonly status = input<string>();

  protected readonly current = computed(() => projectStatus(this.status()));
  protected readonly shown = computed(() => this.projects().projects[this.current()]);

  protected readonly tabs = computed((): TabLink[] => {
    const tabs = { active: $localize`En ejecución`, finished: $localize`Concluidos` };
    return PROJECT_STATUSES.map((status) => ({
      label: `${tabs[status]} (${this.projects().projects[status].length})`,
      queryParams: { status: status === "active" ? null : status },
      current: status === this.current(),
    }));
  });
}
