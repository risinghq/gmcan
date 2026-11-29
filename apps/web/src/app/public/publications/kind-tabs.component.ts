import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicationKindCode } from "@gmcan/contracts/public";

import { PUBLICATION_KINDS } from "./query";

@Component({
  selector: "app-kind-tabs",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <nav [attr.aria-label]="text().kinds">
      @for (kind of kinds; track kind) {
        <a
          [routerLink]="[]"
          [queryParams]="{ type: kind, page: null, year: null }"
          queryParamsHandling="merge"
          [attr.aria-current]="kind === active() ? 'page' : null"
          >{{ text().tabs[kind] }} ({{ counts()[kind] }})</a
        >
      }
    </nav>
  `,
  styles: `
    nav {
      display: flex;
      gap: 28px;
      overflow-x: auto;
      border-bottom: 1px solid var(--rule);
      scrollbar-width: none;
    }

    a {
      display: inline-flex;
      align-items: center;
      flex: none;
      min-height: 48px;
      font-size: 16px;
      font-weight: 600;
      color: var(--text-2);
      text-decoration: none;
      white-space: nowrap;

      &:hover {
        color: var(--ink);
      }
    }

    a[aria-current] {
      color: var(--green);
      box-shadow: inset 0 -3px 0 var(--green);
    }
  `,
})
export class KindTabsComponent {
  private readonly language = inject(SessionService).language;
  protected readonly text = computed(() => this.language().publicationsText);
  protected readonly kinds = PUBLICATION_KINDS;

  readonly active = input.required<PublicationKindCode>();
  readonly counts = input.required<Record<PublicationKindCode, number>>();
}
