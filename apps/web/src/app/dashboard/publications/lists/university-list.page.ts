import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { primaryName } from "@app/dashboard/forms/locale-form";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import { AdminUniversitiesApi } from "@gmcan/contracts/routes";
import { map } from "rxjs";

import { NameListComponent } from "../../lists/name-list.component";
import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST } from "../../paths";

@Component({
  selector: "app-university-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabLinksComponent, NameListComponent],
  template: `
    <div class="list-card">
      <app-tab-links label="Tesis" [tabs]="tabs" />
      <app-name-list
        [list]="list"
        [rows]="universities()"
        searchLabel="Buscar universidad por nombre"
        addLabel="Agregar universidad"
        emptyLabel="Todavía no hay universidades."
      />
    </div>
  `,
})
export default class UniversityListPage {
  protected readonly list = LIST.universities;
  protected readonly tabs = sectionTabs(SECTIONS.theses, LIST.universities);
  protected readonly universities = toSignal(
    inject(ApiClient)
      .call(AdminUniversitiesApi.endpoints.list)
      .pipe(map((rows) => rows.map(({ id, translations }) => ({ id, name: primaryName(translations) })))),
    { initialValue: null },
  );
}
