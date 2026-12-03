import { ChangeDetectionStrategy, Component } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { AdminGroupApi } from "@gmcan/contracts/routes";
import { map } from "rxjs";

import { NameListComponent } from "../../lists/name-list.component";
import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST } from "../../paths";
import { groupRows } from "./group-rows";

@Component({
  selector: "app-equipment-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabLinksComponent, NameListComponent],
  template: `
    <div class="list-card">
      <app-tab-links label="Contenidos" [tabs]="tabs" />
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
  protected readonly tabs = sectionTabs(SECTIONS.content, LIST.equipment);
  protected readonly equipment = toSignal(
    groupRows((api, groupId) =>
      api
        .call(AdminGroupApi.endpoints.equipment, { params: { groupId } })
        .pipe(map((rows) => rows.map(({ id, name }) => ({ id, name })))),
    ),
    { initialValue: null },
  );
}
