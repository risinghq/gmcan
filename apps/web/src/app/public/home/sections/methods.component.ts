import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/public/components/topic-glyph.component";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicGroupTopic } from "@gmcan/contracts/public";

import { HomeSectionComponent } from "./home-section.component";

@Component({
  selector: "app-home-methods",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSectionComponent, RouterLink, TopicGlyphComponent],
  templateUrl: "./methods.component.html",
  styleUrl: "./methods.component.scss",
})
export class HomeMethodsComponent {
  private readonly session = inject(SessionService);

  readonly methods = input.required<PublicGroupTopic[]>();

  protected readonly heading = computed(() => this.session.language().homePage.methods);
}
