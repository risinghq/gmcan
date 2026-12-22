import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AvatarComponent } from "@app/shared/components/avatar.component";
import { SessionService } from "@app/shared/services/session.service";
import { dateText } from "@app/shared/utils/date";
import type { PublicNewsDetail } from "@gmcan/contracts/public";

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
  imports: [AvatarComponent, RouterLink],
  templateUrl: "./article.component.html",
  styleUrl: "./article.component.scss",
})
export class NewsArticleComponent {
  private readonly locale = inject(SessionService).siteLanguage;

  readonly news = input.required<ArticleContent>();

  protected readonly date = computed(() => dateText(this.news().publishedAt, "longDate", this.locale));
}
