import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { PersonComponent } from "@app/dashboard/components/person.component";
import { ListTable } from "@app/dashboard/lists/list-table";
import { SortHeaderComponent } from "@app/dashboard/lists/sort-header.component";
import { urlPage } from "@app/dashboard/lists/url-page";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import { dateLabel } from "@app/shared/utils/date";
import type { AdminProjectListItem } from "@gmcan/contracts/admin";
import { AdminProjectsApi } from "@gmcan/contracts/routes";

import { LIST, item, newItem } from "../../paths";
import { type ProjectStatus, projectStatus, projectStatusOf } from "../project-status";
import { projectTabs } from "../project-tabs";

const EMPTY_LABELS: Record<ProjectStatus, string> = { active: "en ejecución", finished: "concluidos" };

@Component({
  selector: "app-project-list",
  templateUrl: "./project-list.page.html",
  styleUrl: "./project-list.page.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListToolbarComponent,
    EmptyListComponent,
    PersonComponent,
    TabLinksComponent,
    SortHeaderComponent,
    PaginationComponent,
  ],
})
export default class ProjectListPage {
  private readonly router = inject(Router);

  readonly status = input<string>();

  protected readonly current = computed(() => projectStatus(this.status()));
  private readonly projects = toSignal(inject(ApiClient).call(AdminProjectsApi.endpoints.list), { initialValue: [] });

  private readonly lookup = inject(LookupService);

  protected readonly tabs = computed(() =>
    projectTabs(this.current(), this.projects(), this.lookup.fundingSources().length),
  );
  protected readonly emptyLabel = computed(() => EMPTY_LABELS[this.current()]);

  protected readonly table = new ListTable<AdminProjectListItem>({
    page: urlPage(),
    search: (row) => [
      row.title,
      dateLabel(row.startDate, "MMMM y", "es"),
      row.code,
      ...row.members.map((member) => member.name),
    ],
    sort: {
      titulo: (row) => row.title,
      primerAutor: (row) => row.members[0]?.name ?? "",
      fechaInicio: (row) => row.startDate,
      codigo: (row) => row.code,
    },
  });
  protected readonly monthYear = (value: string | null) => dateLabel(value, "MMMM y", "es");

  constructor() {
    effect(() =>
      this.table.show(this.projects().filter((project) => projectStatusOf(project.statusCode) === this.current())),
    );
  }

  protected addProject(): void {
    this.router.navigateByUrl(newItem(LIST.projects));
  }

  protected editProject(id: number): void {
    this.router.navigateByUrl(item(LIST.projects, id));
  }
}
