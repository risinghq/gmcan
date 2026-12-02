import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { rxResource } from "@angular/core/rxjs-interop";
import { MatDialog } from "@angular/material/dialog";
import { MemberService } from "@app/shared/services/member.service";

import { StatusChipComponent } from "../../components/status-chip.component";
import { PublishabilityDialogComponent } from "./dialog.component";
import { publishabilityStatus } from "./utils";

@Component({
  selector: "app-publishability-chip",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusChipComponent],
  template: `
    @if (state(); as state) {
      <button type="button" appStatusChip [tone]="state.tone" (click)="details()">{{ state.label }}</button>
    }
  `,
})
export class PublishabilityChipComponent {
  readonly memberId = input.required<number>();
  readonly memberName = input.required<string>();
  /** The signed-in member reads their own state, since only an administrator reads another member's. */
  readonly own = input(false);

  private readonly members = inject(MemberService);
  private readonly dialog = inject(MatDialog);

  readonly status = rxResource({
    params: () => ({ id: this.memberId(), own: this.own() }),
    stream: ({ params }) =>
      params.own ? this.members.getOwnPublishability() : this.members.getMemberPublishability(params.id),
  });

  readonly state = computed(() => {
    const publishability = this.status.value();
    return publishability ? publishabilityStatus(publishability) : null;
  });

  refresh(): void {
    this.status.reload();
  }

  details(): void {
    const publishability = this.status.value();
    if (!publishability) return;
    this.dialog.open(PublishabilityDialogComponent, {
      width: "560px",
      data: { memberName: this.memberName(), publishability },
    });
  }
}
