import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AvatarComponent } from "@app/shared/components/avatar.component";
import { SessionService } from "@app/shared/services/session.service";
import { dateText } from "@app/shared/utils/date";
import type { PublicNewsDetail } from "@gmcan/contracts/public";

import { NewsShareComponent } from "./share.component";

export type ArticleContent = Pick<
  PublicNewsDetail,
  | "title"
  | "summary"
  | "body"
  | "asset"
  | "publishedAt"
  | "newsKindName"
  | "authorName"
  | "authorSlug"
  | "authorPhotoUrl"
>;

@Component({
  selector: "app-news-article",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvatarComponent, NewsShareComponent, RouterLink],
  template: `
    @let item = news();
    <p class="meta">
      <span class="kind">{{ item.newsKindName }}</span> ·
      <time [attr.datetime]="item.publishedAt">{{ date() }}</time>
    </p>
    <h1>{{ item.title }}</h1>
    @if (item.authorName) {
      <div class="author">
        <app-avatar [src]="item.authorPhotoUrl" [name]="item.authorName" loading="eager" />
        <p>
          {{ language().newsText.by }}
          @if (item.authorSlug) {
            <a [routerLink]="['/members', item.authorSlug]">{{ item.authorName }}</a>
          } @else {
            <strong>{{ item.authorName }}</strong>
          }
        </p>
      </div>
    }
    @if (item.asset) {
      <figure>
        <img [src]="item.asset" alt="" width="1280" height="720" fetchpriority="high" />
      </figure>
    }
    @if (item.summary) {
      <p class="lead">{{ item.summary }}</p>
    }
    @if (item.body) {
      <div class="body" [innerHTML]="item.body"></div>
    }
    @if (url(); as url) {
      <app-news-share [url]="url" [title]="item.title" />
    }
  `,
  styles: `
    :host {
      display: block;
      color: var(--ink);
    }

    p {
      margin: 0;
    }

    .meta {
      font-size: 15px;
      color: var(--text-3);
    }

    .kind {
      font-weight: 600;
      color: var(--green);
    }

    h1 {
      margin: 12px 0 0;
      font-size: clamp(28px, 4vw, 42px);
      font-weight: 600;
      line-height: 1.15;
      text-wrap: balance;
    }

    .author {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 20px;
      font-size: 15px;
    }

    app-avatar {
      width: 40px;
      height: 40px;
    }

    .author a,
    .author strong {
      font-weight: 600;
    }

    a {
      color: var(--green-dark);
      text-underline-offset: 3px;
    }

    figure {
      margin: 32px 0 0;
    }

    img {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      border-radius: var(--radius);
    }

    .lead {
      margin-top: 32px;
      font-size: 18px;
      line-height: 1.7;
      white-space: pre-line;
      text-wrap: pretty;
    }

    .body {
      margin-top: 28px;
      font-size: 16px;
      line-height: 1.7;
      overflow-wrap: anywhere;

      ::ng-deep {
        p,
        ul,
        ol {
          margin: 0 0 1em;
        }

        img {
          max-width: 100%;
          height: auto;
          border-radius: var(--radius);
        }
      }
    }

    app-news-share {
      margin-top: 32px;
      padding-top: 20px;
      border-top: 1px solid var(--rule);
    }
  `,
})
export class NewsArticleComponent {
  protected readonly language = inject(SessionService).language;

  readonly news = input.required<ArticleContent>();
  readonly url = input<string | null>(null);

  protected readonly date = computed(() => dateText(this.news().publishedAt, "longDate", this.language().locale));
}
