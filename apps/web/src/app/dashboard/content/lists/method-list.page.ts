import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { primaryName } from "@app/dashboard/forms/locale-form";
import { BackLinkComponent } from "@app/shared/components/back-link.component";
import { ApiClient } from "@app/shared/services/api-client";
import { AdminMethodsApi } from "@gmcan/contracts/routes";
import { map } from "rxjs";

import { NameListComponent } from "../../lists/name-list.component";
import { LIST } from "../../paths";

@Component({
  selector: "app-method-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BackLinkComponent, NameListComponent],
  template: `
    <div class="list-page">
      <a app-back-link class="list-back" [routerLink]="index">Contenidos</a>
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
  protected readonly index = LIST.content;
  protected readonly methods = toSignal(
    inject(ApiClient)
      .call(AdminMethodsApi.endpoints.list)
      .pipe(map((rows) => rows.map(({ id, translations }) => ({ id, name: primaryName(translations) })))),
  );
}
