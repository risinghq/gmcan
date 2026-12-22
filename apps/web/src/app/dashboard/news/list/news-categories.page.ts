import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import { AdminNewsKindsApi } from "@gmcan/contracts/routes";

import { NameListComponent } from "../../lists/name-list.component";
import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST } from "../../paths";

@Component({
  selector: "app-news-categories",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabLinksComponent, NameListComponent],
  template: `
    <div class="list-page">
      <app-tab-links label="Noticias" [tabs]="tabs" />
      <app-name-list
        [list]="list"
        [rows]="categories()"
        searchLabel="Buscar categoría por nombre"
        addLabel="Agregar categoría"
        emptyLabel="Todavía no hay categorías."
      />
    </div>
  `,
})
export default class NewsCategoriesPage {
  protected readonly list = LIST.newsCategories;
  protected readonly tabs = sectionTabs(SECTIONS.news, LIST.newsCategories);
  protected readonly categories = toSignal(inject(ApiClient).call(AdminNewsKindsApi.endpoints.list));
}
