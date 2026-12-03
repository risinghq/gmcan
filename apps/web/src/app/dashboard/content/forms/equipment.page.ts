import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormGroup, ReactiveFormsModule } from "@angular/forms";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminEquipment } from "@gmcan/contracts/admin";
import { AdminEquipmentApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { optionalText, requiredText } from "../../forms/text-fields";
import { LIST } from "../../paths";

const EQUIPMENT_LIST = LIST.equipment;

/** Equipment specs are model names and sizes, the same in every language, so equipment has no translations. */
@Component({
  selector: "app-equipment-page",
  imports: [ReactiveFormsModule, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./equipment.page.html",
})
export default class EquipmentPage implements OnInit, HasUnsavedChanges {
  readonly item = input<AdminEquipment | null>(null);
  readonly groupId = input.required<number>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = EQUIPMENT_LIST;

  readonly form = new FormGroup({
    name: requiredText(),
    cpu: requiredText(),
    ram: requiredText(),
    gpu: optionalText(),
    storage: requiredText(),
  });
  readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly saving = signal(false);

  ngOnInit(): void {
    const item = this.item();
    if (item) {
      this.form.patchValue({
        name: item.name,
        cpu: item.cpu,
        ram: item.ram,
        gpu: item.gpu ?? "",
        storage: item.storage,
      });
    }
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty;
  }

  save(): Promise<void> {
    const editing = this.item() !== null;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const { gpu, ...specs } = this.form.getRawValue();
        const fields = { ...specs, gpu: gpu.trim() || undefined };
        const id = this.item()?.id;
        if (id === undefined)
          await firstValueFrom(
            this.api.call(AdminEquipmentApi.endpoints.create, { body: { ...fields, groupId: this.groupId() } }),
          );
        else await firstValueFrom(this.api.call(AdminEquipmentApi.endpoints.update, { params: { id }, body: fields }));
        this.form.markAsPristine();
      },
      success: editing ? "Equipo actualizado" : "Equipo agregado",
      failure: "No se pudo guardar el equipo",
      returnTo: EQUIPMENT_LIST,
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (!(await this.flow.confirmDelete("Eliminar equipo", "¿Estás seguro que deseas eliminar este equipo?"))) return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminEquipmentApi.endpoints.remove, { params: { id } }));
        this.form.markAsPristine();
      },
      success: "Equipo eliminado",
      failure: "No se pudo eliminar el equipo",
      returnTo: EQUIPMENT_LIST,
    });
  }
}
