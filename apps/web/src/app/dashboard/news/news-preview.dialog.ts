import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogClose } from "@angular/material/dialog";
import { type ArticleContent, NewsArticleComponent } from "@app/public/news-article/article.component";

@Component({
  selector: "app-news-preview-dialog",
  imports: [MatDialogClose, NewsArticleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <span>Vista previa</span>
      <button type="button" class="button" [mat-dialog-close]="false">Cerrar</button>
    </header>
    <div class="preview">
      <app-news-article [news]="news" />
    </div>
  `,
  styles: `
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 32px;
      border-bottom: 1px solid var(--rule);
      font-weight: 600;
      color: var(--ink);
    }

    .preview {
      max-height: 78vh;
      overflow-y: auto;
      padding: 32px;
    }
  `,
})
export class NewsPreviewDialog {
  protected readonly news = inject<ArticleContent>(MAT_DIALOG_DATA);
}
