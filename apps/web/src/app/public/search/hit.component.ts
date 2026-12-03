import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";

import { highlight } from "./highlight";
import type { SearchHit } from "./hits";

@Component({
  selector: "app-search-hit",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: "./hit.component.html",
  styleUrl: "./hit.component.scss",
})
export class SearchHitComponent {
  readonly hit = input.required<SearchHit>();
  readonly query = input.required<string>();

  protected readonly parts = computed(() => highlight(this.hit().title, this.query()));
}
