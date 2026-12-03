import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicEquipment } from "@gmcan/contracts/public";

@Component({
  selector: "app-equipment-table",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./equipment-table.component.html",
  styleUrl: "./equipment-table.component.scss",
})
export class EquipmentTableComponent {
  protected readonly language = inject(SessionService).language;

  readonly equipment = input.required<PublicEquipment[]>();
}
