import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { NewsMetaComponent } from "@app/shared/components/news-meta.component";
import { SessionService } from "@app/shared/services/session.service";
import { dateText } from "@app/shared/utils/date";
import type { PublicNewsListItem } from "@gmcan/contracts/public";

export type ListedNews = Pick<PublicNewsListItem, "slug" | "title" | "asset" | "publishedAt" | "authorName">;

/** One news entry in a list: kind and date, the title as the row's only link, the author and an optional image. */
@Component({
  selector: "li[app-news-item]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NewsMetaComponent],
  host: { "[class.featured]": "featured()" },
  template: `
    @let item = news();
    <div class="text">
      <app-news-meta class="meta" [type]="kind()" [date]="item.publishedAt" [label]="date()" />
      <a class="link stretched-link" [routerLink]="['/news', item.slug]">{{ item.title }}</a>
      <p class="author">{{ language().newsText[0].by }} {{ item.authorName }}</p>
    </div>
    @if (item.asset; as asset) {
      <div class="image">
        <img [attr.loading]="featured() ? null : 'lazy'" [src]="asset" alt="" />
      </div>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: flex;
      gap: 16px;
      padding: 16px 0;
      border-top: 1px solid #e5e5e5;
    }

    :host(.featured) {
      flex-direction: column;
      gap: 0;
      padding-top: 0;
      border-top: 0;

      .image {
        order: -1;
        width: 100%;
        height: 159px;
        margin-bottom: 16px;
      }
    }

    .text {
      flex: 1;
      min-width: 0;
    }

    .meta {
      margin-bottom: 6px;
      font-size: 13px;
    }

    .link {
      display: block;
      font-size: 15px;
      font-weight: 500;
      line-height: 1.29;
      letter-spacing: 0.3px;
      color: #000000;
      text-decoration: none;
    }

    .author {
      margin: 6px 0 0;
      font-size: 13px;
      color: var(--muted-text);
    }

    .image {
      flex: none;
      width: 70px;
      height: 70px;
      overflow: hidden;
      border-radius: 4px;

      img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 200ms ease-out;
      }
    }

    @media (hover: hover) {
      :host(:hover) {
        .link {
          text-decoration: underline;
        }

        img {
          transform: scale(1.05);
        }
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .image img {
        transition: none;
      }
    }

    @media (max-width: 960px) {
      :host(:not(.featured)) .image {
        width: 60px;
        height: 60px;
      }
    }
  `,
})
export class NewsItemComponent {
  readonly news = input.required<ListedNews>();
  readonly kind = input.required<string>();
  readonly featured = input(false);

  protected readonly language = inject(SessionService).language;
  protected readonly date = computed(() => dateText(this.news().publishedAt, "longDate", this.language().locale));
}
