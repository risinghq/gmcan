import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { pageSlots } from "@app/shared/utils/page-slots";

@Component({
  selector: "app-pagination",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink],
  templateUrl: "./pagination.component.html",
  styleUrl: "./pagination.component.scss",
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly pages = input.required<number>();

  protected readonly slots = computed(() => pageSlots(this.page(), this.pages()));

  protected target(page: number) {
    return { page: page === 1 ? null : page };
  }
}
