import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";

import type { MemberGroup } from "./data";

@Component({
  selector: "app-group-nav",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <nav i18n-aria-label aria-label="Categorías de miembros">
      <ul>
        @for (group of groups(); track group.code) {
          <li>
            <a routerLink="." [fragment]="group.code">
              {{ group.name }}
              <span class="count">{{ group.members.length }}</span>
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    a {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 44px;
      padding: 0 14px;
      border: 1px solid var(--field-border);
      border-radius: var(--radius);
      font-size: 15px;
      color: var(--ink);
      text-decoration: none;
      transition: border-color 150ms ease-out;
    }

    a:hover {
      border-color: var(--green);
    }

    .count {
      font-size: 13px;
      color: var(--text-3);
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class GroupNavComponent {
  readonly groups = input.required<MemberGroup[]>();
}
