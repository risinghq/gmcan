import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogClose } from "@angular/material/dialog";
import { MethodEntryComponent } from "@app/public/research/methods/method-entry.component";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import type { PublicMethod } from "@gmcan/contracts/public";

@Component({
  selector: "app-method-preview-dialog",
  imports: [MatDialogClose, IconComponent, MethodEntryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="close" aria-label="Cerrar vista previa" [mat-dialog-close]="false">
      <app-icon name="x" />
    </button>
    <app-method-entry [method]="method" />
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      padding: 8px 40px 40px;
    }

    .close {
      position: absolute;
      top: 8px;
      right: 8px;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border: 0;
      border-radius: var(--radius);
      background: none;
      color: var(--text-2);
      cursor: pointer;
    }

    .close:hover {
      background: var(--band);
    }
  `,
})
export class MethodPreviewDialog {
  readonly method = inject<PublicMethod>(MAT_DIALOG_DATA);
}
