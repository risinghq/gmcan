import { ChangeDetectionStrategy, Component } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { BackLinkComponent } from "@app/shared/components/back-link.component";
import { AdminGroupApi } from "@gmcan/contracts/routes";
import { map } from "rxjs";

import { NameListComponent } from "../../lists/name-list.component";
import { LIST } from "../../paths";
import { groupRows } from "./group-rows";

@Component({
  selector: "app-equipment-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BackLinkComponent, NameListComponent],
  template: `
    <div class="list-page">
      <a app-back-link class="list-back" [routerLink]="index">Contenidos</a>
      <app-name-list
        [list]="list"
        [rows]="equipment()"
        searchLabel="Buscar equipo por nombre"
        addLabel="Agregar equipo"
        emptyLabel="Todavía no hay equipos."
      />
    </div>
  `,
})
export default class EquipmentListPage {
  protected readonly list = LIST.equipment;
  protected readonly index = LIST.content;
  protected readonly equipment = toSignal(
    groupRows((api, groupId) =>
      api
        .call(AdminGroupApi.endpoints.equipment, { params: { groupId } })
        .pipe(map((rows) => rows.map(({ id, name }) => ({ id, name })))),
    ),
  );
}
