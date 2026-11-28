import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";

import { linkMatches, type SiteSection } from "../site-map";

@Component({
  selector: "app-section-nav",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @let text = language();
    <nav [attr.aria-label]="text[section().label]">
      <ul>
        @for (link of section().links; track link.label) {
          @let current = linkMatches(link, path());
          <li [class.nested]="link.fragment">
            <a
              [routerLink]="link.path"
              [fragment]="link.fragment"
              [class.current]="current"
              [attr.aria-current]="current ? 'page' : null"
              >{{ text[link.label] }}</a
            >
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    ul {
      display: flex;
      gap: 8px;
      margin: 0;
      padding: 0;
      overflow-x: auto;
      list-style: none;

      @media (min-width: 961px) {
        flex-direction: column;
        gap: 2px;
        overflow: visible;
      }
    }

    li {
      flex: none;
    }

    a {
      display: block;
      padding: 10px 12px;
      border: 1px solid var(--rule);
      border-radius: var(--radius);
      font-size: 15px;
      line-height: 1.5;
      color: var(--text-2);
      text-decoration: none;
      white-space: nowrap;

      @media (min-width: 961px) {
        border-color: transparent;
        white-space: normal;
      }
    }

    a:hover {
      color: var(--ink);
      background: var(--band);
    }

    a.current {
      border-color: transparent;
      font-weight: 600;
      color: var(--green-dark);
      background: var(--green-faint);
    }

    .nested a {
      @media (min-width: 961px) {
        padding-left: 28px;
      }
    }
  `,
})
export class SectionNavComponent {
  readonly section = input.required<SiteSection>();
  readonly path = input.required<string>();

  protected readonly language = inject(SessionService).language;
  protected readonly linkMatches = linkMatches;
}
