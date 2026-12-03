import { ChangeDetectionStrategy, Component, effect, inject, input } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { ListTable, byName } from "@app/dashboard/lists/list-table";
import { SortHeaderComponent } from "@app/dashboard/lists/sort-header.component";
import { urlPage } from "@app/dashboard/lists/url-page";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";

import { item, newItem } from "../paths";

export interface NameRow {
  id: number;
  name: string;
}

/** A searchable list of named records whose forms live at `<list>/new` and `<list>/:id`. */
@Component({
  selector: "app-name-list",
  templateUrl: "./name-list.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyListComponent, ListToolbarComponent, PaginationComponent, RouterLink, SortHeaderComponent],
})
export class NameListComponent {
  private readonly router = inject(Router);

  readonly list = input.required<string>();
  /** Null while the rows load, so the empty state waits for them. */
  readonly rows = input.required<NameRow[] | null>();
  readonly searchLabel = input.required<string>();
  readonly addLabel = input.required<string>();
  readonly emptyLabel = input.required<string>();

  protected readonly table = new ListTable<NameRow>({ page: urlPage(), sort: byName });
  protected readonly newItem = newItem;

  constructor() {
    effect(() => this.table.show((this.rows() ?? []).toSorted((a, b) => a.name.localeCompare(b.name))));
  }

  protected edit(id: number): void {
    this.router.navigateByUrl(item(this.list(), id));
  }
}
