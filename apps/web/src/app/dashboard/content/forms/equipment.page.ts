import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { filled } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminEquipment } from "@gmcan/contracts/admin";
import { AdminEquipmentApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { LIST } from "../../paths";

const EQUIPMENT_LIST = LIST.equipment;

function fieldsOf(item: AdminEquipment | null) {
  return {
    name: item?.name ?? "",
    cpu: item?.cpu ?? "",
    ram: item?.ram ?? "",
    gpu: item?.gpu ?? "",
    storage: item?.storage ?? "",
  };
}

/** Equipment specs are model names and sizes, the same in every language, so equipment has no translations. */
@Component({
  selector: "app-equipment-page",
  imports: [FormRoot, FormField, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./equipment.page.html",
})
export default class EquipmentPage implements HasUnsavedChanges {
  readonly item = input<AdminEquipment | null>(null);
  readonly groupId = input.required<number>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = EQUIPMENT_LIST;

  readonly edit = draft(() => fieldsOf(this.item()));
  readonly form = form(this.edit.value, (equipment) => {
    filled(equipment.name);
    filled(equipment.cpu);
    filled(equipment.ram);
    filled(equipment.storage);
  });
  readonly saving = signal(false);

  isDirty(): boolean {
    return this.edit.changed();
  }

  save(): Promise<void> {
    const editing = this.item() !== null;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const { gpu, ...specs } = this.form().value();
        const fields = { ...specs, gpu: gpu.trim() || undefined };
        const id = this.item()?.id;
        if (id === undefined)
          await firstValueFrom(
            this.api.call(AdminEquipmentApi.endpoints.create, { body: { ...fields, groupId: this.groupId() } }),
          );
        else await firstValueFrom(this.api.call(AdminEquipmentApi.endpoints.update, { params: { id }, body: fields }));
        this.edit.commit();
        this.form().reset();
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
        this.edit.commit();
        this.form().reset();
      },
      success: "Equipo eliminado",
      failure: "No se pudo eliminar el equipo",
      returnTo: EQUIPMENT_LIST,
    });
  }
}
