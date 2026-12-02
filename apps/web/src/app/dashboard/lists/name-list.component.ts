import { AfterViewInit, ChangeDetectionStrategy, Component, effect, inject, input, viewChild } from "@angular/core";
import { MatPaginator } from "@angular/material/paginator";
import { MatSort, MatSortHeader } from "@angular/material/sort";
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatRow,
  MatRowDef,
  MatTable,
} from "@angular/material/table";
import { Router, RouterLink } from "@angular/router";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { ListTable, byName } from "@app/dashboard/lists/list-table";

import { item, newItem } from "../paths";

export interface NameRow {
  id: number;
  name: string;
}

/** A searchable list of named records whose forms live at `<list>/new` and `<list>/:id`. */
@Component({
  selector: "app-name-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EmptyListComponent,
    ListToolbarComponent,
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
    RouterLink,
  ],
  template: `
    <app-list-toolbar [label]="searchLabel()" (search)="table.filter($event)">
      <a class="center button" [routerLink]="newItem(list())">{{ addLabel() }}</a>
    </app-list-toolbar>
    <table mat-table [dataSource]="table.dataSource" [hidden]="table.notFound()" matSort>
      <ng-container matColumnDef="nombre">
        <th mat-header-cell *matHeaderCellDef mat-sort-header>Nombre</th>
        <td mat-cell *matCellDef="let row">
          <button type="button" class="row-action">{{ row.name }}</button>
        </td>
      </ng-container>
      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row class="clickable-row" *matRowDef="let row; columns: columns" (click)="edit(row.id)"></tr>
    </table>
    <mat-paginator [hidden]="!table.paged()" />
    @if (rows() && table.notFound()) {
      <app-empty-list [searching]="table.searching()">{{ emptyLabel() }}</app-empty-list>
    }
  `,
})
export class NameListComponent implements AfterViewInit {
  private readonly router = inject(Router);

  readonly list = input.required<string>();
  /** Null while the rows load, so the empty state waits for them. */
  readonly rows = input.required<NameRow[] | null>();
  readonly searchLabel = input.required<string>();
  readonly addLabel = input.required<string>();
  readonly emptyLabel = input.required<string>();

  protected readonly columns = ["nombre"];
  protected readonly table = new ListTable<NameRow>({ sort: byName });
  protected readonly newItem = newItem;
  private readonly matSort = viewChild.required(MatSort);
  private readonly paginator = viewChild.required(MatPaginator);

  constructor() {
    effect(() => this.table.show((this.rows() ?? []).toSorted((a, b) => a.name.localeCompare(b.name))));
  }

  ngAfterViewInit(): void {
    this.table.attach(this.matSort(), this.paginator());
  }

  protected edit(id: number): void {
    this.router.navigateByUrl(item(this.list(), id));
  }
}
