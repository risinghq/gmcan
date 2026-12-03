import { Dialog, DialogRef } from "@angular/cdk/dialog";
import type { ComponentType } from "@angular/cdk/portal";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { panelConfig } from "@app/shared/overlay/overlay-config";

/** Frames a draft rendered by its public component, inside a dialog opened with `openPreview`. */
@Component({
  selector: "app-preview-frame",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h2>Vista previa</h2>
      <button type="button" class="button" (click)="ref.close()">Cerrar</button>
    </header>
    <div class="preview">
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      max-height: calc(100dvh - 32px);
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

    .preview {
      overflow-y: auto;
      padding: 32px;
    }

    @media (max-width: 600px) {
      header {
        padding: 12px 16px;
      }

      .preview {
        padding: 24px 16px;
      }
    }
  `,
})
export class PreviewFrameComponent {
  protected readonly ref = inject(DialogRef);
}

export function openPreview<D>(dialog: Dialog, component: ComponentType<unknown>, data: D): DialogRef {
  return dialog.open(component, { ...panelConfig("920px", "Vista previa", data), autoFocus: "dialog" });
}
