import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { PublicEquipment } from "@gmcan/contracts/public";

@Component({
  selector: "app-equipment-table",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./equipment-table.component.html",
  styleUrl: "./equipment-table.component.scss",
})
export class EquipmentTableComponent {
  readonly equipment = input.required<PublicEquipment[]>();
}
