import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import type { FacilitiesData } from "@app/public/about/data";
import { PageHeaderComponent } from "@app/public/components/page-header.component";
import { SessionService } from "@app/shared/services/session.service";

import { EquipmentTableComponent } from "./equipment-table.component";
import { ProgramListComponent } from "./program-list.component";

@Component({
  selector: "app-facilities-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EquipmentTableComponent, PageHeaderComponent, ProgramListComponent],
  template: `
    @let data = facilities();
    <app-page-header [heading]="language().resources" [lead]="data.group.facilities" />
    @if (data.equipment.length > 0) {
      <app-equipment-table [equipment]="data.equipment" />
    }
    @if (data.software.length > 0) {
      <app-program-list [software]="data.software" />
    }
  `,
  styles: `
    :host > * + * {
      margin-top: 48px;
    }
  `,
})
export default class FacilitiesPageComponent {
  protected readonly language = inject(SessionService).language;

  readonly facilities = input.required<FacilitiesData>();
}
