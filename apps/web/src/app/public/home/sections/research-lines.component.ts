import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/public/components/topic-glyph.component";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicGroupTopic } from "@gmcan/contracts/public";

import { HomeSectionComponent } from "./home-section.component";

@Component({
  selector: "app-home-research-lines",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSectionComponent, RouterLink, TopicGlyphComponent],
  templateUrl: "./research-lines.component.html",
  styleUrl: "./research-lines.component.scss",
})
export class HomeResearchLinesComponent {
  private readonly session = inject(SessionService);

  readonly lines = input.required<PublicGroupTopic[]>();

  protected readonly heading = computed(() => this.session.language().linesInvestigation);
}
