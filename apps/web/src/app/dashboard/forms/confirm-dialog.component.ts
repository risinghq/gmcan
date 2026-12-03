import { DIALOG_DATA, Dialog, DialogRef } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { panelConfig } from "@app/shared/overlay/overlay-config";
import { firstValueFrom } from "rxjs";

export interface ConfirmDialogData {
  title: string;
  text: string;
  confirm: string;
  dismiss: string;
}

@Component({
  selector: "app-confirm-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dialog-body">
      <h2 class="dialog-title">{{ data.title }}</h2>
      <p class="dialog-text">{{ data.text }}</p>
      <div class="dialog-actions">
        <button type="button" class="text-link" (click)="ref.close(true)">{{ data.confirm }}</button>
        <button type="button" class="button" cdkFocusInitial (click)="ref.close(false)">{{ data.dismiss }}</button>
      </div>
    </div>
  `,
})
class ConfirmDialogComponent {
  protected readonly data = inject<ConfirmDialogData>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
}

/** Closing the dialog any way other than the confirm action resolves false. */
export async function confirmAction(dialog: Dialog, data: ConfirmDialogData): Promise<boolean> {
  const ref = dialog.open<boolean, ConfirmDialogData>(ConfirmDialogComponent, {
    ...panelConfig("480px", data.title, data),
    role: "alertdialog",
  });
  return (await firstValueFrom(ref.closed)) === true;
}
