import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { PublicSoftware } from "@gmcan/contracts/public";

@Component({
  selector: "app-program-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: "./program-list.component.html",
  styleUrl: "./program-list.component.scss",
})
export class ProgramListComponent {
  readonly software = input.required<PublicSoftware[]>();
}
