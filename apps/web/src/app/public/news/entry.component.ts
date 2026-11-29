import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";
import { dateText } from "@app/shared/utils/date";
import type { PublicNewsListItem } from "@gmcan/contracts/public";

@Component({
  selector: "app-news-entry",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @let item = news();
    <p class="meta">
      <span class="kind">{{ item.newsKindName }}</span> ·
      <time [attr.datetime]="item.publishedAt">{{ date() }}</time>
      @if (item.authorName) {
        · {{ item.authorName }}
      }
    </p>
    <h2>
      <a [routerLink]="['/news', item.slug]">{{ item.title }}</a>
    </h2>
    @if (item.summary) {
      <p class="summary">{{ item.summary }}</p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 24px 0;
      border-bottom: 1px solid var(--rule);
    }

    p {
      margin: 0;
    }

    .meta {
      font-size: 14px;
      color: var(--text-3);
    }

    .kind {
      font-weight: 600;
      color: var(--green);
    }

    h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      line-height: 1.35;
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

    .summary {
      display: -webkit-box;
      overflow: hidden;
      font-size: 15px;
      line-height: 1.6;
      color: var(--text-2);
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
  `,
})
export class NewsEntryComponent {
  private readonly language = inject(SessionService).language;

  readonly news = input.required<PublicNewsListItem>();

  protected readonly date = computed(() => dateText(this.news().publishedAt, "d MMM y", this.language().locale));
}
