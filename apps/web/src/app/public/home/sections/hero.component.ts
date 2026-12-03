import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";

import type { HomeCounter } from "../types";

@Component({
  selector: "app-home-hero",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  styleUrl: "./hero.component.scss",
  templateUrl: "./hero.component.html",
})
export class HomeHeroComponent {
  readonly summary = input.required<string>();
  readonly counters = input.required<HomeCounter[]>();
}
