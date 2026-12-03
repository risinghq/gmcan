import { DIALOG_DATA, Dialog, DialogRef } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { panelConfig } from "@app/shared/overlay/overlay-config";
import type { MemberPublishability } from "@gmcan/contracts/admin";

import { publishabilityStatus } from "./utils";

interface PublishabilityDialogData {
  memberName: string;
  publishability: MemberPublishability;
}

@Component({
  selector: "app-publishability-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./dialog.component.html",
})
class PublishabilityDialogComponent {
  protected readonly data = inject<PublishabilityDialogData>(DIALOG_DATA);
  protected readonly ref = inject(DialogRef);
  protected readonly status = publishabilityStatus(this.data.publishability);
}

export function openPublishability(dialog: Dialog, data: PublishabilityDialogData): void {
  dialog.open(PublishabilityDialogComponent, panelConfig("560px", "Estado de publicación", data));
}
