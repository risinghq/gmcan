import {
  type AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  viewChild,
} from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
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
import { ApiClient } from "@app/shared/services/api-client";
import { AuthService } from "@app/shared/services/auth.service";
import { LookupService } from "@app/shared/services/lookup.service";
import type { PublicationKindCode } from "@gmcan/contracts/public";
import { PublicPublicationsApi } from "@gmcan/contracts/routes";
import { switchMap } from "rxjs";

import { item, newItem } from "../../paths";
import {
  type PublicationRow,
  authoredBy,
  publicationRows,
  publicationSearchText,
  publicationSort,
} from "../publication-row";

interface MineCopy {
  columns: string[];
  search: string;
  add: string;
  empty: string;
}

const MINE: Record<PublicationKindCode, MineCopy> = {
  journal_article: {
    columns: ["titulo", "primerAutor", "publicacion"],
    search: "Buscar artículos por título o fecha de publicación",
    add: "Agregar artículo",
    empty: "Todavía no tienes artículos.",
  },
  thesis: {
    columns: ["titulo", "tipo", "autores", "universidad", "publicacion"],
    search: "Buscar tesis por título, universidad o fecha de publicación",
    add: "Agregar tesis",
    empty: "Todavía no tienes tesis.",
  },
  conference_paper: {
    columns: ["titulo", "primerAutor", "publicacion", "evento"],
    search: "Buscar resumen por título, fecha de publicación o evento",
    add: "Agregar resumen",
    empty: "Todavía no tienes resúmenes en eventos.",
  },
};

@Component({
  selector: "app-my-publications",
  templateUrl: "./my-publications.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListToolbarComponent,
    EmptyListComponent,
    PersonComponent,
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
export default class MyPublicationsPage implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly lookup = inject(LookupService);
  private readonly api = inject(ApiClient);

  readonly kind = input.required<PublicationKindCode>();
  readonly list = input.required<string>();

  protected readonly copy = computed(() => MINE[this.kind()]);
  protected readonly table = new ListTable<PublicationRow>({ search: publicationSearchText, sort: publicationSort });
  private readonly publications = toSignal(
    toObservable(this.kind).pipe(
      switchMap((kindCode) => this.api.call(PublicPublicationsApi.endpoints.list, { query: { kindCode } })),
    ),
    { initialValue: [] },
  );

  private readonly paginator = viewChild.required(MatPaginator);
  private readonly matSort = viewChild.required(MatSort);

  constructor() {
    effect(() => {
      const user = this.auth.user();
      this.table.show(user ? publicationRows(authoredBy(this.publications(), user.id), this.lookup) : []);
    });
  }

  ngAfterViewInit(): void {
    this.table.attach(this.matSort(), this.paginator());
  }

  protected add(): void {
    this.router.navigateByUrl(newItem(this.list()));
  }

  protected edit(id: number): void {
    this.router.navigateByUrl(item(this.list(), id));
  }
}
