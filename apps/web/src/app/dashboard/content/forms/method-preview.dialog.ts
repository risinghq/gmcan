import { DIALOG_DATA } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { PreviewFrameComponent } from "@app/dashboard/components/preview/preview-frame.component";
import { MethodEntryComponent } from "@app/public/research/methods/method-entry.component";
import type { PublicMethod } from "@gmcan/contracts/public";

@Component({
  selector: "app-method-preview-dialog",
  imports: [PreviewFrameComponent, MethodEntryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-preview-frame>
      <app-method-entry [method]="method" />
    </app-preview-frame>
  `,
})
export class MethodPreviewDialog {
  protected readonly method = inject<PublicMethod>(DIALOG_DATA);
}
