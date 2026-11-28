import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from "@angular/material/dialog";
import { firstValueFrom } from "rxjs";

export interface ConfirmDialogData {
  title: string;
  text: string;
  confirm: string;
  dismiss: string;
}

@Component({
  selector: "app-confirm-dialog",
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="title-mat" mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content class="mat-text-dialog">{{ data.text }}</mat-dialog-content>
    <mat-dialog-actions class="mat-dialog-justify" align="end">
      <button type="button" class="text-link tap-target" [mat-dialog-close]="true">{{ data.confirm }}</button>
      <button type="button" class="button" [mat-dialog-close]="false" cdkFocusInitial>
        {{ data.dismiss }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .tap-target {
      min-width: 44px;
      min-height: 44px;
    }
  `,
})
export class ConfirmDialogComponent {
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
}

/** Closing the dialog any way other than the confirm action resolves false. */
export async function confirmAction(dialog: MatDialog, data: ConfirmDialogData): Promise<boolean> {
  const ref = dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
    width: "530px",
    maxWidth: "calc(100vw - 32px)",
    data,
  });
  return (await firstValueFrom(ref.afterClosed())) === true;
}
