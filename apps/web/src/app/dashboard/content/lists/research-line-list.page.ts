import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { primaryName } from "@app/dashboard/forms/locale-form";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import { AdminResearchLinesApi } from "@gmcan/contracts/routes";
import { map } from "rxjs";

import { NameListComponent } from "../../lists/name-list.component";
import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST } from "../../paths";

@Component({
  selector: "app-research-line-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabLinksComponent, NameListComponent],
  template: `
    <div class="list-card">
      <app-tab-links label="Contenidos" [tabs]="tabs" />
      <app-name-list
        [list]="list"
        [rows]="lines()"
        searchLabel="Buscar línea por nombre"
        addLabel="Agregar línea"
        emptyLabel="Todavía no hay líneas de investigación."
      />
    </div>
  `,
})
export default class ResearchLineListPage {
  protected readonly list = LIST.researchLines;
  protected readonly tabs = sectionTabs(SECTIONS.content, LIST.researchLines);
  protected readonly lines = toSignal(
    inject(ApiClient)
      .call(AdminResearchLinesApi.endpoints.list)
      .pipe(map((rows) => rows.map(({ id, translations }) => ({ id, name: primaryName(translations) })))),
    { initialValue: null },
  );
}
