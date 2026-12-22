import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import { AdminFundingSourcesApi, AdminProjectsApi } from "@gmcan/contracts/routes";

import { NameListComponent } from "../../lists/name-list.component";
import { LIST } from "../../paths";
import { projectTabs } from "../project-tabs";

@Component({
  selector: "app-funding-source-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabLinksComponent, NameListComponent],
  template: `
    <div class="list-page">
      <app-tab-links label="Proyectos" [tabs]="tabs()" />
      <app-name-list
        [list]="list"
        [rows]="sources()"
        searchLabel="Buscar fuente por nombre"
        addLabel="Agregar fuente"
        emptyLabel="Todavía no hay fuentes de financiamiento."
      />
    </div>
  `,
})
export default class FundingSourceListPage {
  private readonly api = inject(ApiClient);
  private readonly projects = toSignal(this.api.call(AdminProjectsApi.endpoints.list));

  protected readonly list = LIST.fundingSources;
  protected readonly sources = toSignal(this.api.call(AdminFundingSourcesApi.endpoints.list));
  protected readonly tabs = computed(() => projectTabs("funding", this.projects() ?? [], this.sources()?.length ?? 0));
}
