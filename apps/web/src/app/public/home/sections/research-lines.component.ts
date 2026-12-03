import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/public/components/topic-glyph.component";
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
  readonly lines = input.required<PublicGroupTopic[]>();
}
