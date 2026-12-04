import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { PersonComponent } from "@app/dashboard/components/person.component";
import { ListTable } from "@app/dashboard/lists/list-table";
import { SortHeaderComponent } from "@app/dashboard/lists/sort-header.component";
import { urlPage } from "@app/dashboard/lists/url-page";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";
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
    SortHeaderComponent,
    PaginationComponent,
  ],
})
export default class AbstractListPage {
  private readonly router = inject(Router);

  protected readonly tabs = sectionTabs(SECTIONS.abstracts, LIST.abstracts);
  protected readonly abstracts = new ListTable<AdminPublicationListItem>({
    rows: toSignal(
      inject(ApiClient).call(AdminPublicationsApi.endpoints.list, { query: { kindCode: "conference_paper" } }),
    ),
    page: urlPage(),
    search: (row) => [row.title, row.firstAuthorName, dateLabel(row.publishedAt, "MMMM y", "es"), row.eventName],
    sort: {
      titulo: (row) => row.title,
      primerAutor: (row) => row.firstAuthorName,
      presentacion: (row) => row.publishedAt,
      evento: (row) => row.eventName,
    },
  });
  protected readonly monthYear = (value: string | null) => dateLabel(value, "MMMM y", "es");

  protected addResumen(): void {
    this.router.navigateByUrl(newItem(LIST.abstracts));
  }

  protected editResumen(id: number): void {
    this.router.navigateByUrl(item(LIST.abstracts, id));
  }
}
