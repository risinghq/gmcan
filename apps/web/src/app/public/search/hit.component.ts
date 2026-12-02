import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";

import { highlight } from "./highlight";
import type { SearchHit } from "./hits";

@Component({
  selector: "app-search-hit",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink],
  template: `
    @let item = hit();
    <p class="meta">
      <span class="type">{{ item.type }}</span>
      @if (item.meta) {
        · {{ item.meta }}
      }
    </p>
    <h2>
      @if (item.external) {
        <a [href]="item.link" target="_blank" rel="noopener"><ng-container [ngTemplateOutlet]="title" /></a>
      } @else {
        <a [routerLink]="item.link" [queryParams]="item.queryParams"><ng-container [ngTemplateOutlet]="title" /></a>
      }
    </h2>
    @if (item.sub) {
      <p class="sub">{{ item.sub }}</p>
    }

    <ng-template #title>
      @for (part of parts(); track $index) {
        @if (part.match) {
          <mark>{{ part.text }}</mark>
        } @else {
          {{ part.text }}
        }
      }
    </ng-template>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    p {
      margin: 0;
    }

    .meta {
      font-size: 14px;
      color: var(--text-3);
    }

    .type {
      font-weight: 600;
      color: var(--ink);
    }

    h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      line-height: 1.4;
      text-wrap: pretty;
    }

    a {
      color: var(--ink);
      text-decoration: none;

      &:hover {
        color: var(--green-dark);
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    }

    mark {
      padding: 0 2px;
      background: var(--green-light);
      color: inherit;
    }

    .sub {
      font-size: 15px;
      line-height: 1.5;
      color: var(--text-2);
    }
  `,
})
export class SearchHitComponent {
  readonly hit = input.required<SearchHit>();
  readonly query = input.required<string>();

  protected readonly parts = computed(() => highlight(this.hit().title, this.query()));
}
