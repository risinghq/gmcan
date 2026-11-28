import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";

import type { HomeCounter } from "../types";

@Component({
  selector: "app-home-hero",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  styleUrl: "./hero.component.scss",
  template: `
    @let text = labels();
    <div class="intro">
      <h1>{{ text.title }}</h1>
      <p class="lead">{{ summary() }}</p>
      <a class="button button-inverse" routerLink="/about/research-lines">{{ text.linesAction }}</a>
    </div>
    <ul class="counters">
      @for (counter of counters(); track counter.label) {
        <li>
          <a [routerLink]="counter.link" [queryParams]="counter.queryParams">
            <strong>{{ counter.value }}</strong><span> {{ counter.label }}</span>
          </a>
        </li>
      }
    </ul>
  `,
})
export class HomeHeroComponent {
  private readonly session = inject(SessionService);

  readonly summary = input.required<string>();
  readonly counters = input.required<HomeCounter[]>();

  protected readonly labels = computed(() => this.session.language().homePage);
}
