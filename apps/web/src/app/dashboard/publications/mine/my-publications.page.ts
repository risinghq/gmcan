import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { rxResource } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { PersonComponent } from "@app/dashboard/components/person.component";
import { canAddOwnPublication } from "@app/dashboard/guards/own-publication.guard";
import { ListTable } from "@app/dashboard/lists/list-table";
import { SortHeaderComponent } from "@app/dashboard/lists/sort-header.component";
import { urlPage } from "@app/dashboard/lists/url-page";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";
import { ApiClient } from "@app/shared/services/api-client";
import { AuthService } from "@app/shared/services/auth.service";
import { AuthzService } from "@app/shared/services/authz.service";
import { LookupService } from "@app/shared/services/lookup.service";
import type { PublicationKindCode } from "@gmcan/contracts/public";
import { PublicPublicationsApi } from "@gmcan/contracts/routes";

import { item, newItem } from "../../paths";
import {
  type PublicationRow,
  authoredBy,
  publicationRows,
  publicationSearchText,
  publicationSort,
} from "../publication-row";

type MineColumn = "titulo" | "primerAutor" | "autores" | "tipo" | "universidad" | "evento" | "publicacion";

const COLUMN_LABELS: Record<MineColumn, string> = {
  titulo: "Título",
  primerAutor: "Primer autor",
  autores: "Autor(es)",
  tipo: "Tipo",
  universidad: "Universidad",
  evento: "Evento",
  publicacion: "Publicación",
};

interface MineCopy {
  columns: MineColumn[];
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
  imports: [ListToolbarComponent, EmptyListComponent, PersonComponent, SortHeaderComponent, PaginationComponent],
})
export default class MyPublicationsPage {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly authz = inject(AuthzService);
  private readonly lookup = inject(LookupService);
  private readonly api = inject(ApiClient);

  readonly kind = input.required<PublicationKindCode>();
  readonly list = input.required<string>();

  protected readonly copy = computed(() => MINE[this.kind()]);
  /** Every member adds their own theses. */
  protected readonly canAdd = computed(() => canAddOwnPublication(this.authz, this.kind()));
  protected readonly labels = COLUMN_LABELS;
  private readonly publications = rxResource({
    params: () => ({ kindCode: this.kind() }),
    stream: ({ params }) => this.api.call(PublicPublicationsApi.endpoints.list, { query: params }),
  });

  protected readonly table = new ListTable<PublicationRow>({
    rows: () => {
      const user = this.auth.user();
      if (!user || !this.publications.hasValue()) return undefined;
      return publicationRows(authoredBy(this.publications.value(), user.id), this.lookup);
    },
    page: urlPage(),
    search: publicationSearchText,
    sort: publicationSort,
  });
  protected add(): void {
    this.router.navigateByUrl(newItem(this.list()));
  }

  protected edit(id: number): void {
    this.router.navigateByUrl(item(this.list(), id));
  }
}
