import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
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
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { LookupService } from "@app/shared/services/lookup.service";

import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST } from "../../paths";

@Component({
  selector: "app-news-categories",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListToolbarComponent,
    EmptyListComponent,
    TabLinksComponent,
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
  ],
  template: `
    <div class="list-card">
      <app-tab-links label="Noticias" [tabs]="tabs" />
      <app-list-toolbar label="Buscar categoría por nombre" (search)="filter($event)" />
      @if (categories().length > 0) {
        <table mat-table [dataSource]="categories()">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Nombre de categoría</th>
            <td mat-cell *matCellDef="let row">{{ row.name }}</td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
      } @else {
        <app-empty-list [searching]="search() !== ''">Todavía no hay categorías.</app-empty-list>
      }
    </div>
  `,
})
export default class NewsCategoriesPage {
  private readonly lookup = inject(LookupService);

  protected readonly tabs = sectionTabs(SECTIONS.news, LIST.newsCategories);
  protected readonly columns = ["name"];
  protected readonly search = signal("");
  protected readonly categories = computed(() => {
    const search = this.search();
    return this.lookup.newsKinds().filter((kind) => kind.name.toLowerCase().includes(search));
  });

  protected filter(text: string): void {
    this.search.set(text.trim().toLowerCase());
  }
}
