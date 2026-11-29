import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { SessionService } from "@app/shared/services/session.service";

type Slot = { page: number } | { gap: string };

export function pageSlots(page: number, pages: number): Slot[] {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((n) => n >= 1 && n <= pages)
    .toSorted((a, b) => a - b);

  return shown.flatMap((n, index) => {
    const previous = shown[index - 1];
    return previous !== undefined && n - previous > 1 ? [{ gap: `gap-${n}` }, { page: n }] : [{ page: n }];
  });
}

@Component({
  selector: "app-pagination",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink],
  template: `
    @let label = text();
    <nav [attr.aria-label]="label.label">
      @if (page() > 1) {
        <a
          [routerLink]="[]"
          [queryParams]="target(page() - 1)"
          queryParamsHandling="merge"
          [attr.aria-label]="label.previous"
        >
          <app-icon name="chevron-left" />
        </a>
      }
      @for (slot of slots(); track "page" in slot ? slot.page : slot.gap) {
        @if ("page" in slot) {
          <a
            [routerLink]="[]"
            [queryParams]="target(slot.page)"
            queryParamsHandling="merge"
            [attr.aria-current]="slot.page === page() ? 'page' : null"
            [attr.aria-label]="label.page + ' ' + slot.page"
            >{{ slot.page }}</a
          >
        } @else {
          <span aria-hidden="true">…</span>
        }
      }
      @if (page() < pages()) {
        <a
          [routerLink]="[]"
          [queryParams]="target(page() + 1)"
          queryParamsHandling="merge"
          [attr.aria-label]="label.next"
        >
          <app-icon name="chevron-right" />
        </a>
      }
    </nav>
  `,
  styles: `
    nav {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
    }

    a,
    span {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border-radius: var(--radius);
      font-size: 15px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: var(--ink);
      text-decoration: none;
    }

    a {
      border: 1px solid var(--field-border);

      &:hover {
        border-color: var(--green);
        color: var(--green-dark);
      }
    }

    a[aria-current] {
      border-color: var(--green);
      background: var(--green);
      color: #ffffff;
    }

    span {
      color: var(--text-3);
    }
  `,
})
export class PaginationComponent {
  private readonly language = inject(SessionService).language;
  protected readonly text = computed(() => this.language().paginationText);

  readonly page = input.required<number>();
  readonly pages = input.required<number>();

  protected readonly slots = computed(() => pageSlots(this.page(), this.pages()));

  protected target(page: number) {
    return { page: page === 1 ? null : page };
  }
}
