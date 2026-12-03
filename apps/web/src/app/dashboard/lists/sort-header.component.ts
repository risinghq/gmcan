import { ChangeDetectionStrategy, Component, type Signal, computed, input } from "@angular/core";
import { IconComponent } from "@app/shared/components/icon/icon.component";

export interface SortState {
  column: string;
  direction: "asc" | "desc";
}

/** A table whose rows a header click orders. */
export interface Sortable {
  readonly order: Signal<SortState | null>;
  sortBy(column: string): void;
}

/** Ascending, then descending, then back to the list's own order. */
export function nextSort(current: SortState | null, column: string): SortState | null {
  if (current?.column !== column) return { column, direction: "asc" };
  return current.direction === "asc" ? { column, direction: "desc" } : null;
}

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

@Component({
  selector: "th[appSortHeader]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { "[attr.aria-sort]": "direction() ? ARIA_SORT[direction()!] : null" },
  template: `
    <button type="button" (click)="table().sortBy(appSortHeader())">
      <ng-content />
      <app-icon name="arrow-up" [class.active]="direction()" [class.desc]="direction() === 'desc'" />
    </button>
  `,
  styles: `
    button {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-height: 44px;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }

    app-icon {
      font-size: 16px;
      opacity: 0;
      transition:
        opacity 150ms ease-out,
        transform 150ms ease-out;
    }

    button:hover app-icon,
    button:focus-visible app-icon {
      opacity: 0.5;
    }

    app-icon.active,
    button:hover app-icon.active {
      opacity: 1;
    }

    app-icon.desc {
      transform: rotate(180deg);
    }

    @media (prefers-reduced-motion: reduce) {
      app-icon {
        transition: none;
      }
    }
  `,
})
export class SortHeaderComponent {
  readonly appSortHeader = input.required<string>();
  readonly table = input.required<Sortable>();

  protected readonly ARIA_SORT = ARIA_SORT;
  protected readonly direction = computed(() => {
    const sort = this.table().order();
    return sort?.column === this.appSortHeader() ? sort.direction : null;
  });
}
