import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { type Params, RouterLink } from "@angular/router";

/** A tab is either a filter on the current page (`queryParams`) or another page (`path`). */
export interface TabLink {
  label: string;
  path?: string;
  queryParams?: Params;
  current: boolean;
}

@Component({
  selector: "app-tab-links",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <nav [attr.aria-label]="label()">
      @for (tab of tabs(); track tab.label) {
        <a
          [routerLink]="tab.path ?? []"
          [queryParams]="tab.queryParams"
          [queryParamsHandling]="tab.path ? '' : 'merge'"
          [attr.aria-current]="tab.current ? 'page' : null"
          >{{ tab.label }}</a
        >
      }
    </nav>
  `,
  styles: `
    :host {
      display: block;
    }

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
export class TabLinksComponent {
  readonly label = input.required<string>();
  readonly tabs = input.required<TabLink[]>();
}
