import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import {
  MatTable,
  MatColumnDef,
  MatHeaderCellDef,
  MatHeaderCell,
  MatCellDef,
  MatCell,
  MatHeaderRowDef,
  MatHeaderRow,
  MatRowDef,
  MatRow,
} from "@angular/material/table";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { LookupService } from "@app/shared/services/lookup.service";
import { ProjectService } from "@app/shared/services/project.service";

import { projectTabs } from "../project-tabs";

@Component({
  selector: "app-funding-sources",
  templateUrl: "./funding-sources.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListToolbarComponent,
    EmptyListComponent,
    TabLinksComponent,
    MatTable,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatCellDef,
    MatCell,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow,
  ],
})
export default class FundingSourcesPage {
  private readonly lookup = inject(LookupService);

  private readonly projects = toSignal(inject(ProjectService).listAdminProjects(), { initialValue: [] });

  protected readonly tabs = computed(() =>
    projectTabs("funding", this.projects(), this.lookup.fundingSources().length),
  );
  protected readonly columns = ["name"];
  protected readonly search = signal("");
  protected readonly sources = computed(() => {
    const search = this.search();
    return this.lookup.fundingSources().filter((source) => source.name.toLowerCase().includes(search));
  });

  protected filter(text: string): void {
    this.search.set(text.trim().toLowerCase());
  }
}
