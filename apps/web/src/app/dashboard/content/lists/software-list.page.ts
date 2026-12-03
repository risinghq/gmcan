import { ChangeDetectionStrategy, Component } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { primaryName } from "@app/dashboard/forms/locale-form";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { AdminGroupApi } from "@gmcan/contracts/routes";
import { map } from "rxjs";

import { NameListComponent } from "../../lists/name-list.component";
import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST } from "../../paths";
import { groupRows } from "./group-rows";

@Component({
  selector: "app-software-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabLinksComponent, NameListComponent],
  template: `
    <div class="list-card">
      <app-tab-links label="Contenidos" [tabs]="tabs" />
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
  protected readonly tabs = sectionTabs(SECTIONS.content, LIST.software);
  protected readonly software = toSignal(
    groupRows((api, groupId) =>
      api
        .call(AdminGroupApi.endpoints.software, { params: { groupId } })
        .pipe(map((rows) => rows.map(({ id, translations }) => ({ id, name: primaryName(translations) })))),
    ),
    { initialValue: null },
  );
}
