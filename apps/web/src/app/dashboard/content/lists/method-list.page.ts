import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { primaryName } from "@app/dashboard/forms/locale-form";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import { AdminMethodsApi } from "@gmcan/contracts/routes";
import { map } from "rxjs";

import { NameListComponent } from "../../lists/name-list.component";
import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST } from "../../paths";

@Component({
  selector: "app-method-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabLinksComponent, NameListComponent],
  template: `
    <div class="list-card">
      <app-tab-links label="Contenidos" [tabs]="tabs" />
      <app-name-list
        [list]="list"
        [rows]="methods()"
        searchLabel="Buscar método por nombre"
        addLabel="Agregar método"
        emptyLabel="Todavía no hay métodos."
      />
    </div>
  `,
})
export default class MethodListPage {
  protected readonly list = LIST.methods;
  protected readonly tabs = sectionTabs(SECTIONS.content, LIST.methods);
  protected readonly methods = toSignal(
    inject(ApiClient)
      .call(AdminMethodsApi.endpoints.list)
      .pipe(map((rows) => rows.map(({ id, translations }) => ({ id, name: primaryName(translations) })))),
    { initialValue: null },
  );
}
