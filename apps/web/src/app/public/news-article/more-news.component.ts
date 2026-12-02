import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";
import { dateText } from "@app/shared/utils/date";
import type { PublicNewsListItem } from "@gmcan/contracts/public";

@Component({
  selector: "app-more-news",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @let text = language();
    <section aria-labelledby="more-news">
      <h2 id="more-news">{{ text.moreNews }}</h2>
      <ul>
        @for (item of items(); track item.id) {
          <li>
            <p>
              <span class="kind">{{ item.newsKindName }}</span> ·
              <time [attr.datetime]="item.publishedAt">{{ date(item.publishedAt) }}</time>
            </p>
            <h3>
              <a [routerLink]="['/news', item.slug]">{{ item.title }}</a>
            </h3>
          </li>
        }
      </ul>
      <a class="all" routerLink="/news">{{ text.homePage.allNews }} ({{ total() }})</a>
    </section>
  `,
  styles: `
    h2 {
      margin: 0;
      padding-bottom: 12px;
      border-bottom: 2px solid var(--ink);
      font-size: 22px;
      font-weight: 600;
      color: var(--ink);
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 18px 0;
      border-bottom: 1px solid var(--rule);
    }

    p {
      margin: 0;
      font-size: 14px;
      color: var(--text-3);
    }

    .kind {
      font-weight: 600;
      color: var(--green);
    }

    h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 600;
      line-height: 1.4;
      text-wrap: pretty;
    }

    h3 a {
      color: var(--ink);
      text-decoration: none;

      &:hover {
        color: var(--green-dark);
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    }

    .all {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      margin-top: 12px;
      font-size: 16px;
      font-weight: 600;
      color: var(--green-dark);
    }
  `,
})
export class MoreNewsComponent {
  protected readonly language = inject(SessionService).language;

  readonly items = input.required<PublicNewsListItem[]>();
  readonly total = input.required<number>();

  protected date(value: string): string {
    return dateText(value, "d MMM y", this.language().locale);
  }
}
