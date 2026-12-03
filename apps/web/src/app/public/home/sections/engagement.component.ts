import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";

import { HomeSectionComponent } from "./home-section.component";

@Component({
  selector: "app-home-engagement",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSectionComponent, RouterLink],
  templateUrl: "./engagement.component.html",
  styleUrl: "./engagement.component.scss",
})
export class HomeEngagementComponent {
  private readonly session = inject(SessionService);

  readonly photo = input.required<string | null>();
  readonly email = input.required<string>();

  protected readonly labels = computed(() => this.session.language().homePage);
}
