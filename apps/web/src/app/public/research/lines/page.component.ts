import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { PageHeaderComponent } from "@app/public/components/page-header.component";

import type { ResearchViewModel } from "../types";
import { LineEntryComponent } from "./line-entry.component";

@Component({
  selector: "app-research-lines-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LineEntryComponent, PageHeaderComponent],
  template: `
    <app-page-header
      i18n-heading
      heading="Líneas de investigación"
      i18n-lead
      lead="Líneas unidas por la simulación computacional. Cada una indica los métodos que usa y su producción publicada."
    />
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
  readonly research = input.required<ResearchViewModel>();
}
