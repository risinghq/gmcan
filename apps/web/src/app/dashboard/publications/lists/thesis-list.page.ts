import { type AfterViewInit, ChangeDetectionStrategy, Component, effect, inject, viewChild } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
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
import { LookupService } from "@app/shared/services/lookup.service";
import { PublicPublicationsApi } from "@gmcan/contracts/routes";

import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST, item, newItem } from "../../paths";
import { type PublicationRow, publicationRows, publicationSearchText, publicationSort } from "../publication-row";

@Component({
  selector: "app-thesis-list",
  templateUrl: "./thesis-list.page.html",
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
export default class ThesisListPage implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly lookup = inject(LookupService);

  protected readonly tabs = sectionTabs(SECTIONS.theses, LIST.theses);
  readonly displayedColumns = ["titulo", "tipo", "autores", "universidad", "publicacion"];
  readonly theses = new ListTable<PublicationRow>({ search: publicationSearchText, sort: publicationSort });
  private readonly publications = toSignal(
    inject(ApiClient).call(PublicPublicationsApi.endpoints.list, { query: { kindCode: "thesis" } }),
    {
      initialValue: [],
    },
  );

  private readonly thesesSort = viewChild.required("thesesSort", { read: MatSort });
  private readonly thesesPaginator = viewChild.required("thesesPaginator", { read: MatPaginator });

  constructor() {
    effect(() => this.theses.show(publicationRows(this.publications(), this.lookup)));
  }

  ngAfterViewInit(): void {
    this.theses.attach(this.thesesSort(), this.thesesPaginator());
  }

  addThesis(): void {
    this.router.navigateByUrl(newItem(LIST.theses));
  }

  editThesis(id: number): void {
    this.router.navigateByUrl(item(LIST.theses, id));
  }
}
