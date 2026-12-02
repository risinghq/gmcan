import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogClose } from "@angular/material/dialog";
import { MethodEntryComponent } from "@app/public/research/methods/method-entry.component";
import type { PublicMethod } from "@gmcan/contracts/public";

@Component({
  selector: "app-method-preview-dialog",
  imports: [MatDialogClose, MethodEntryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <span>Vista previa</span>
      <button type="button" class="button" [mat-dialog-close]="false">Cerrar</button>
    </header>
    <div class="preview">
      <app-method-entry [method]="method" />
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
export class MethodPreviewDialog {
  readonly method = inject<PublicMethod>(MAT_DIALOG_DATA);
}
