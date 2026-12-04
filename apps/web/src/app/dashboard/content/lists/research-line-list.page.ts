import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { primaryName } from "@app/dashboard/forms/locale-form";
import { BackLinkComponent } from "@app/shared/components/back-link.component";
import { ApiClient } from "@app/shared/services/api-client";
import { AdminResearchLinesApi } from "@gmcan/contracts/routes";
import { map } from "rxjs";

import { NameListComponent } from "../../lists/name-list.component";
import { LIST } from "../../paths";

@Component({
  selector: "app-research-line-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BackLinkComponent, NameListComponent],
  template: `
    <div class="list-page">
      <a app-back-link class="list-back" [routerLink]="index">Contenidos</a>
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
  protected readonly index = LIST.content;
  protected readonly lines = toSignal(
    inject(ApiClient)
      .call(AdminResearchLinesApi.endpoints.list)
      .pipe(map((rows) => rows.map(({ id, translations }) => ({ id, name: primaryName(translations) })))),
  );
}
