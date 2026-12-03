import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/public/components/topic-glyph.component";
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
  readonly methods = input.required<PublicGroupTopic[]>();
}
