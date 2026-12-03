import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/public/components/topic-glyph.component";
import { SessionService } from "@app/shared/services/session.service";

import type { ResearchLineView } from "../types";

@Component({
  selector: "app-line-entry",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TopicGlyphComponent],
  templateUrl: "./line-entry.component.html",
  styleUrl: "./line-entry.component.scss",
})
export class LineEntryComponent {
  protected readonly language = inject(SessionService).language;

  readonly line = input.required<ResearchLineView>();
}
