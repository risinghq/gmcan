import { type AfterViewInit, ChangeDetectionStrategy, Component, inject, viewChild } from "@angular/core";
import { MatPaginator } from "@angular/material/paginator";
import { MatSort, MatSortHeader } from "@angular/material/sort";
import {
  MatTable,
  MatColumnDef,
  MatHeaderCellDef,
  MatHeaderCell,
  MatCellDef,
  MatCell,
  MatHeaderRowDef,
  MatHeaderRow,
  MatRowDef,
  MatRow,
} from "@angular/material/table";
import { Router } from "@angular/router";
import { EmptyListComponent } from "@app/shared/components/empty-list.component";
import { ListToolbarComponent } from "@app/shared/components/list-toolbar.component";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { EventService } from "@app/shared/services/event.service";
import { ListTable, byName } from "@app/shared/tables/list-table";
import type { PublicEvent } from "@gmcan/contracts/public";

import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST, item, newItem } from "../../paths";

@Component({
  selector: "app-event-list",
  templateUrl: "./event-list.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListToolbarComponent,
    EmptyListComponent,
    TabLinksComponent,
    MatTable,
    MatSort,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatSortHeader,
    MatCellDef,
    MatCell,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow,
    MatPaginator,
  ],
})
export default class EventListPage implements AfterViewInit {
  private readonly router = inject(Router);

  protected readonly tabs = sectionTabs(SECTIONS.abstracts, LIST.events);
  readonly displayedColumns = ["nombre", "pais", "ciudad"];
  readonly events = new ListTable<PublicEvent>({
    sort: { ...byName, pais: (row) => row.country, ciudad: (row) => row.city },
  });

  private readonly eventsSort = viewChild.required("eventsSort", { read: MatSort });
  private readonly eventsPaginator = viewChild.required("eventsPaginator", { read: MatPaginator });

  constructor() {
    inject(EventService)
      .listAdmin()
      .subscribe((rows) => this.events.show(rows));
  }

  ngAfterViewInit(): void {
    this.events.attach(this.eventsSort(), this.eventsPaginator());
  }

  addEvento(): void {
    this.router.navigateByUrl(newItem(LIST.events));
  }

  editEvento(id: number): void {
    this.router.navigateByUrl(item(LIST.events, id));
  }
}
