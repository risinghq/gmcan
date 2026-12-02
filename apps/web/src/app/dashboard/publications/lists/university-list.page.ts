import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RefService } from "@app/dashboard/services/ref.service";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";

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
  protected readonly universities = toSignal(inject(RefService).listUniversities(), { initialValue: null });
}
