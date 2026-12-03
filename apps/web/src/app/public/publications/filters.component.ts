import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { IconComponent } from "@app/shared/components/icon/icon.component";

import { OLDER } from "./query";

export interface LineOption {
  id: number;
  name: string;
}

@Component({
  selector: "app-publication-filters",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink],
  templateUrl: "./filters.component.html",
  styleUrl: "./filters.component.scss",
})
export class PublicationFiltersComponent {
  protected readonly older = OLDER;

  readonly q = input.required<string>();
  readonly lineId = input.required<number | null>();
  readonly year = input.required<string | null>();
  readonly lines = input.required<readonly LineOption[]>();
  readonly years = input.required<readonly string[]>();

  readonly search = output<string>();
  readonly line = output<string>();
}
