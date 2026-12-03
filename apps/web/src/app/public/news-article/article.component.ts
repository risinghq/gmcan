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
  templateUrl: "./article.component.html",
  styleUrl: "./article.component.scss",
})
export class NewsArticleComponent {
  protected readonly language = inject(SessionService).language;

  readonly news = input.required<ArticleContent>();
  readonly url = input<string | null>(null);

  protected readonly date = computed(() => dateText(this.news().publishedAt, "longDate", this.language().locale));
}
