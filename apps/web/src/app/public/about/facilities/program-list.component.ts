import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicSoftware } from "@gmcan/contracts/public";

@Component({
  selector: "app-program-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: "./program-list.component.html",
  styleUrl: "./program-list.component.scss",
})
export class ProgramListComponent {
  protected readonly language = inject(SessionService).language;

  readonly software = input.required<PublicSoftware[]>();
}
