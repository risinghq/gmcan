import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";

export interface Crumb {
  label: string;
  link?: string;
}

@Component({
  selector: "app-breadcrumb",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <nav [attr.aria-label]="language.breadcrumb">
      <ol>
        @for (crumb of crumbs(); track $index; let last = $last) {
          <li>
            @if (crumb.link && !last) {
              <a [routerLink]="crumb.link">{{ crumb.label }}</a>
            } @else {
              <span [attr.aria-current]="last ? 'page' : null">{{ crumb.label }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    ol {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 0;
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: 14px;
      line-height: 1.5;
      color: var(--text-3);
    }

    li + li::before {
      content: "/" / "";
      margin: 0 8px;
      color: var(--text-3);
    }

    a {
      color: var(--green);
      text-decoration: none;
    }

    a:hover {
      text-decoration: underline;
      text-underline-offset: 0.2em;
    }

    [aria-current] {
      color: var(--ink);
    }
  `,
})
export class BreadcrumbComponent {
  readonly trail = input.required<readonly Crumb[]>();

  protected readonly language = inject(SessionService).language();

  protected readonly crumbs = computed<readonly Crumb[]>(() => [
    { label: this.language.home, link: "/" },
    ...this.trail(),
  ]);
}
