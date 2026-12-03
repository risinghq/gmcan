import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router } from "@angular/router";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { ListTable, byName } from "@app/dashboard/lists/list-table";
import { SortHeaderComponent } from "@app/dashboard/lists/sort-header.component";
import { urlPage } from "@app/dashboard/lists/url-page";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import type { PublicEvent } from "@gmcan/contracts/public";
import { AdminEventsApi } from "@gmcan/contracts/routes";

import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST, item, newItem } from "../../paths";

@Component({
  selector: "app-event-list",
  templateUrl: "./event-list.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ListToolbarComponent, EmptyListComponent, TabLinksComponent, SortHeaderComponent, PaginationComponent],
})
export default class EventListPage {
  private readonly router = inject(Router);

  protected readonly tabs = sectionTabs(SECTIONS.abstracts, LIST.events);
  protected readonly events = new ListTable<PublicEvent>({
    page: urlPage(),
    sort: { ...byName, pais: (row) => row.country, ciudad: (row) => row.city },
  });

  constructor() {
    inject(ApiClient)
      .call(AdminEventsApi.endpoints.list)
      .subscribe((rows) => this.events.show(rows));
  }

  protected addEvento(): void {
    this.router.navigateByUrl(newItem(LIST.events));
  }

  protected editEvento(id: number): void {
    this.router.navigateByUrl(item(LIST.events, id));
  }
}
