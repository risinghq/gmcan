import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";

import { HomeSectionComponent } from "./home-section.component";

@Component({
  selector: "app-home-engagement",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSectionComponent, RouterLink],
  templateUrl: "./engagement.component.html",
  styleUrl: "./engagement.component.scss",
})
export class HomeEngagementComponent {
  readonly photo = input.required<string | null>();
  readonly email = input.required<string>();
}
