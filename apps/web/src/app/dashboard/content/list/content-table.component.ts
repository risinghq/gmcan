import { AfterViewInit, ChangeDetectionStrategy, Component, inject, input, viewChild } from "@angular/core";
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
import { EmptyListComponent } from "@app/shared/components/empty-list.component";
import { ListToolbarComponent } from "@app/shared/components/list-toolbar.component";

import { item, newItem } from "../../paths";
import { ContentTable } from "./table";

@Component({
  selector: "app-content-table",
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
    @let list = table();
    <app-list-toolbar [label]="searchLabel()" (search)="list.filter($event)">
      <a class="center button" [routerLink]="newItem(list.list)">
        {{ addLabel() }}
      </a>
    </app-list-toolbar>
    <table mat-table [dataSource]="list.dataSource" [hidden]="list.notFound()" matSort>
      <ng-container matColumnDef="nombre">
        <th mat-header-cell *matHeaderCellDef mat-sort-header>Nombre</th>
        <td mat-cell *matCellDef="let row">
          <button type="button" class="row-action">{{ row.name }}</button>
        </td>
      </ng-container>
      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row class="clickable-row" *matRowDef="let row; columns: columns" (click)="edit(row.id)"></tr>
    </table>
    <mat-paginator [hidden]="!list.paged()" />
    @if (list.notFound()) {
      <app-empty-list [searching]="list.searching()">{{ emptyLabel() }}</app-empty-list>
    }
  `,
})
export class ContentTableComponent implements AfterViewInit {
  private readonly router = inject(Router);

  readonly table = input.required<ContentTable>();
  readonly searchLabel = input.required<string>();
  readonly addLabel = input.required<string>();
  readonly emptyLabel = input.required<string>();

  readonly columns = ["nombre"];
  private readonly tableSort = viewChild.required(MatSort);
  private readonly paginator = viewChild.required(MatPaginator);

  ngAfterViewInit(): void {
    this.table().attach(this.tableSort(), this.paginator());
  }

  protected readonly newItem = newItem;

  edit(id: number): void {
    this.router.navigateByUrl(item(this.table().list, id));
  }
}
