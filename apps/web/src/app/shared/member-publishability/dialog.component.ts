import { Component, inject, ChangeDetectionStrategy } from "@angular/core";
import { MatButton } from "@angular/material/button";
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from "@angular/material/dialog";
import type { MemberPublishability } from "@gmcan/contracts/admin";

import { publishabilityStatus } from "./utils";

interface PublishabilityDialogData {
  memberName: string;
  publishability: MemberPublishability;
}

@Component({
  selector: "app-publishability-dialog",
  standalone: true,
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose, MatButton],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: "./dialog.component.html",
})
export class PublishabilityDialogComponent {
  protected data = inject<PublishabilityDialogData>(MAT_DIALOG_DATA);
  protected status = publishabilityStatus(this.data.publishability);
}
