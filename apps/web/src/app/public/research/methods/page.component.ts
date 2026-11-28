import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { PageHeaderComponent } from "@app/shared/components/page-header.component";
import { SessionService } from "@app/shared/services/session.service";

import type { ResearchViewModel } from "../types";
import { MethodEntryComponent } from "./method-entry.component";

@Component({
  selector: "app-methods-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MethodEntryComponent, PageHeaderComponent],
  template: `
    <app-page-header [heading]="language().researchText.methodsTitle" [lead]="language().researchText.methodsLead" />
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
  protected readonly language = inject(SessionService).language;

  readonly research = input.required<ResearchViewModel>();
}
