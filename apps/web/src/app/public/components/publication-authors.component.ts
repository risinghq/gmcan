import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { PublicationAuthor } from "@gmcan/contracts/public";

@Component({
  selector: "app-publication-authors",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <ul>
      @for (author of authors(); track author.authorOrder) {
        <li>
          @if (author.kind === "registered" && author.memberId === highlight()) {
            <b>{{ author.name }}</b>
          } @else if (author.kind === "registered") {
            <a [routerLink]="['/members', author.memberSlug]">{{ author.name }}</a>
          } @else {
            <span>{{ author.name }}</span>
          }
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      font-size: 15px;
      line-height: 1.5;
      color: var(--text-2);
      text-wrap: pretty;
    }

    ul {
      display: inline;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: inline;
    }

    li:not(:last-child)::after {
      content: ", ";
    }

    a {
      color: var(--green-dark);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    }

    b {
      font-weight: 600;
      color: var(--ink);
    }
  `,
})
export class PublicationAuthorsComponent {
  readonly authors = input.required<readonly PublicationAuthor[]>();
  readonly highlight = input<number>();
}
