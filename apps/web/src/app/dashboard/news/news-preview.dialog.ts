import { DIALOG_DATA } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { PreviewFrameComponent } from "@app/dashboard/components/preview/preview-frame.component";
import { type ArticleContent, NewsArticleComponent } from "@app/public/news-article/article.component";

@Component({
  selector: "app-news-preview-dialog",
  imports: [PreviewFrameComponent, NewsArticleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-preview-frame>
      <app-news-article [news]="news" />
    </app-preview-frame>
  `,
})
export class NewsPreviewDialog {
  protected readonly news = inject<ArticleContent>(DIALOG_DATA);
}
