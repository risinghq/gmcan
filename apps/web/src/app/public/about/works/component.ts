import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicGroup } from "@gmcan/contracts/public";

@Component({
  selector: "app-works",
  templateUrl: "./component.html",
  styleUrl: "./component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class WorksComponent {
  readonly language = inject(SessionService).language;
  readonly group = input.required<PublicGroup>();
}
