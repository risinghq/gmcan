import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { type ListedPublication, PublicationEntryComponent } from "@app/public/components/publication-entry.component";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";
import { paginate } from "@app/shared/utils/paginate";

const PAGE_SIZE = 10;

@Component({
  selector: "app-member-publications",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaginationComponent, PublicationEntryComponent],
  template: `
    @let shown = paged();
    <div class="heading">
      <h2 i18n>Publicaciones</h2>
      <span>{{ publications().length }}</span>
    </div>
    <ol>
      @for (pub of shown.items; track pub.id) {
        <li><app-publication-entry [publication]="pub" [level]="3" withKind [highlight]="memberId()" /></li>
      }
    </ol>
    @if (shown.pages > 1) {
      <app-pagination [page]="shown.page" [pages]="shown.pages" />
    }
  `,
  styles: `
    :host {
      display: block;
    }

    .heading {
      display: flex;
      align-items: baseline;
      gap: 12px;
      padding-bottom: 12px;
      border-bottom: 2px solid var(--ink);
    }

    h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      color: var(--ink);
    }

    span {
      font-size: 14px;
      font-variant-numeric: tabular-nums;
      color: var(--text-3);
    }

    ol {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    app-pagination {
      display: block;
      margin-top: 32px;
    }
  `,
})
export class MemberPublicationsComponent {
  readonly publications = input.required<ListedPublication[]>();
  readonly memberId = input.required<number>();
  readonly page = input.required<number>();

  protected readonly paged = computed(() => paginate(this.publications(), this.page(), PAGE_SIZE));
}
