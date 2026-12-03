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
  templateUrl: "./pagination.component.html",
  styleUrl: "./pagination.component.scss",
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
