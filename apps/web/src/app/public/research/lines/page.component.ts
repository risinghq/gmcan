import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { PageHeaderComponent } from "@app/public/components/page-header.component";
import { SessionService } from "@app/shared/services/session.service";

import type { ResearchViewModel } from "../types";
import { LineEntryComponent } from "./line-entry.component";

@Component({
  selector: "app-research-lines-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LineEntryComponent, PageHeaderComponent],
  template: `
    <app-page-header [heading]="language().linesInvestigation" [lead]="language().researchText.linesLead" />
    @for (line of research().lines; track line.id) {
      <app-line-entry [line]="line" />
    }
  `,
  styles: `
    app-line-entry + app-line-entry {
      margin-top: 56px;
      border-top: 1px solid var(--rule);
    }
  `,
})
export default class ResearchLinesPageComponent {
  protected readonly language = inject(SessionService).language;

  readonly research = input.required<ResearchViewModel>();
}
