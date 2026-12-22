import { Dialog, DIALOG_DATA, DialogRef } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, inject, resource } from "@angular/core";
import { DomSanitizer, type SafeHtml } from "@angular/platform-browser";
import { panelConfig } from "@app/shared/overlay/overlay-config";
import { languagePath } from "@app/shared/site-language";
import type { Locale } from "@gmcan/contracts/locale";
import type { PreviewDraft } from "@gmcan/contracts/public";

interface PreviewData {
  locale: Locale;
  draft: PreviewDraft;
}

/**
 * Shows a draft as the public site renders it.
 *
 * The frame runs no scripts, so the page the server answers is trusted as it
 * is. Never add `allow-scripts`: the frame keeps this page's origin so an image
 * that is not saved yet, a `blob:` address, still loads.
 */
@Component({
  selector: "app-preview-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h2>Vista previa</h2>
      <button type="button" class="button" (click)="ref.close()">Cerrar</button>
    </header>
    @if (page.hasValue()) {
      <iframe
        title="Vista previa"
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        [srcdoc]="page.value()"
      ></iframe>
    } @else if (page.error()) {
      <div class="message" role="alert">
        <p>No se pudo cargar la vista previa.</p>
        <button type="button" class="button" (click)="page.reload()">Reintentar</button>
      </div>
    } @else {
      <p class="message" role="status">Cargando vista previa…</p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: calc(100dvh - 32px);
    }

    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 12px 32px;
      border-bottom: 1px solid var(--rule);
    }

    h2 {
      margin: 0;
      color: var(--ink);
      font-size: 16px;
      font-weight: 600;
    }

    iframe {
      flex: 1;
      min-height: 0;
      width: 100%;
      border: 0;
    }

    .message {
      margin: 0;
      padding: 32px;
    }

    .message p {
      margin: 0 0 16px;
    }

    @media (max-width: 600px) {
      header {
        padding: 12px 16px;
      }

      .message {
        padding: 24px 16px;
      }
    }
  `,
})
export class PreviewDialog {
  protected readonly ref = inject(DialogRef);
  private readonly data = inject<PreviewData>(DIALOG_DATA);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly page = resource({
    loader: ({ abortSignal }) => this.render(abortSignal),
  });

  private async render(signal: AbortSignal): Promise<SafeHtml> {
    const response = await fetch(languagePath("/preview", this.data.locale), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(this.data.draft),
      signal,
    });
    if (!response.ok) throw new Error(`The preview answered ${response.status}`);
    return this.sanitizer.bypassSecurityTrustHtml(await response.text());
  }
}

export function openPreview(dialog: Dialog, locale: Locale, draft: PreviewDraft): void {
  const data: PreviewData = { locale, draft };
  dialog.open(PreviewDialog, { ...panelConfig("920px", "Vista previa", data), autoFocus: "dialog" });
}
