import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RefService } from "@app/dashboard/services/ref.service";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";

import { NameListComponent } from "../../lists/name-list.component";
import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST } from "../../paths";

@Component({
  selector: "app-journal-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabLinksComponent, NameListComponent],
  template: `
    <div class="list-card">
      <app-tab-links label="Artículos" [tabs]="tabs" />
      <app-name-list
        [list]="list"
        [rows]="journals()"
        searchLabel="Buscar revista por nombre"
        addLabel="Agregar revista"
        emptyLabel="Todavía no hay revistas."
      />
    </div>
  `,
})
export default class JournalListPage {
  protected readonly list = LIST.journals;
  protected readonly tabs = sectionTabs(SECTIONS.articles, LIST.journals);
  protected readonly journals = toSignal(inject(RefService).listJournals(), { initialValue: null });
}
