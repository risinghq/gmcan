import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicGroupTopic } from "@gmcan/contracts/public";

@Component({
  selector: "app-method",
  templateUrl: "./component.html",
  styleUrl: "./component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class MethodComponent {
  readonly language = inject(SessionService).language;
  readonly methods = input.required<PublicGroupTopic[]>();
}
