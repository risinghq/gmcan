import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { PageHeaderComponent } from "@app/public/components/page-header.component";

import type { ResearchViewModel } from "../types";
import { MethodEntryComponent } from "./method-entry.component";

@Component({
  selector: "app-methods-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MethodEntryComponent, PageHeaderComponent],
  template: `
    <app-page-header
      i18n-heading
      heading="Métodos de simulación"
      i18n-lead
      lead="De la escala atómica a la magnética. Para cada método: qué calcula, en qué líneas lo usamos y con qué programas."
    />
    @for (method of research().methods; track method.id) {
      <app-method-entry [method]="method" />
    }
  `,
  styles: `
    app-method-entry + app-method-entry {
      margin-top: 56px;
      border-top: 1px solid var(--rule);
    }
  `,
})
export default class MethodsPageComponent {
  readonly research = input.required<ResearchViewModel>();
}
