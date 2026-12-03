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
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { PersonComponent } from "@app/dashboard/components/person.component";
import { ListTable } from "@app/dashboard/lists/list-table";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import { dateLabel } from "@app/shared/utils/date";
import type { AdminPublicationListItem } from "@gmcan/contracts/admin";
import { AdminPublicationsApi } from "@gmcan/contracts/routes";

import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST, item, newItem } from "../../paths";

@Component({
  selector: "app-abstract-list",
  templateUrl: "./abstract-list.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListToolbarComponent,
    EmptyListComponent,
    PersonComponent,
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
export default class AbstractListPage implements AfterViewInit {
  private readonly router = inject(Router);

  protected readonly tabs = sectionTabs(SECTIONS.abstracts, LIST.abstracts);
  readonly displayedColumns = ["titulo", "primerAutor", "presentacion", "evento"];
  readonly abstracts = new ListTable<AdminPublicationListItem>({
    search: (row) => [row.title, row.firstAuthorName, dateLabel(row.publishedAt, "MMMM y", "es"), row.eventName],
    sort: {
      titulo: (row) => row.title,
      primerAutor: (row) => row.firstAuthorName,
      presentacion: (row) => row.publishedAt,
      evento: (row) => row.eventName,
    },
  });
  protected readonly monthYear = (value: string | null) => dateLabel(value, "MMMM y", "es");

  private readonly abstractsSort = viewChild.required("abstractsSort", { read: MatSort });
  private readonly abstractsPaginator = viewChild.required("abstractsPaginator", { read: MatPaginator });

  constructor() {
    inject(ApiClient)
      .call(AdminPublicationsApi.endpoints.list, { query: { kindCode: "conference_paper" } })
      .subscribe((rows) => this.abstracts.show(rows));
  }

  ngAfterViewInit(): void {
    this.abstracts.attach(this.abstractsSort(), this.abstractsPaginator());
  }

  addResumen(): void {
    this.router.navigateByUrl(newItem(LIST.abstracts));
  }

  editResumen(id: number): void {
    this.router.navigateByUrl(item(LIST.abstracts, id));
  }
}
