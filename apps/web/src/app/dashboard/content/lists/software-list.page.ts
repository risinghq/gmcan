import { ChangeDetectionStrategy, Component } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { primaryName } from "@app/dashboard/forms/locale-form";
import { BackLinkComponent } from "@app/shared/components/back-link.component";
import { AdminGroupApi } from "@gmcan/contracts/routes";
import { map } from "rxjs";

import { NameListComponent } from "../../lists/name-list.component";
import { LIST } from "../../paths";
import { groupRows } from "./group-rows";

@Component({
  selector: "app-software-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BackLinkComponent, NameListComponent],
  template: `
    <div class="list-page">
      <a app-back-link class="list-back" [routerLink]="index">Contenidos</a>
      <app-name-list
        [list]="list"
        [rows]="software()"
        searchLabel="Buscar software por nombre"
        addLabel="Agregar software"
        emptyLabel="Todavía no hay software."
      />
    </div>
  `,
})
export default class SoftwareListPage {
  protected readonly list = LIST.software;
  protected readonly index = LIST.content;
  protected readonly software = toSignal(
    groupRows((api, groupId) =>
      api
        .call(AdminGroupApi.endpoints.software, { params: { groupId } })
        .pipe(map((rows) => rows.map(({ id, translations }) => ({ id, name: primaryName(translations) })))),
    ),
  );
}
