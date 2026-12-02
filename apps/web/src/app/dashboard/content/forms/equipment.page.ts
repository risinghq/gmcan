import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormGroup, ReactiveFormsModule } from "@angular/forms";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { GroupService } from "@app/shared/services/group.service";
import type { AdminEquipment } from "@gmcan/contracts/admin";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { RecordSave } from "../../forms/record-save";
import { optionalText, requiredText } from "../../forms/text-fields";
import { LIST } from "../../paths";

const EQUIPMENT_LIST = LIST.equipment;

/** Equipment specs are model names and sizes, the same in every language, so equipment has no translations. */
@Component({
  selector: "app-equipment-page",
  imports: [ReactiveFormsModule, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  template: `
    <app-content-form
      [backTo]="list"
      [saveLabel]="item() ? 'Guardar cambios' : 'Guardar equipo'"
      [deleteLabel]="item() ? 'Eliminar equipo' : null"
      [canSave]="valid() && !saving()"
      [busy]="saving()"
      (save)="save()"
      (remove)="remove()"
    >
      <form [formGroup]="form" class="mt-24 mb-32">
        <div class="flex-news">
          <div class="mr-32 full-width">
            <label class="text-category" for="equipment-name">
              Nombre del equipo <span class="red-text">*</span>
            </label>
            <input id="equipment-name" class="input-category" formControlName="name" />
          </div>
          <div class="full-width">
            <label class="text-category" for="equipment-cpu">CPU</label>
            <input id="equipment-cpu" class="input-category" formControlName="cpu" />
          </div>
        </div>
        <div class="flex-news">
          <div class="mr-32 full-width">
            <label class="text-category" for="equipment-ram">RAM</label>
            <input id="equipment-ram" class="input-category" formControlName="ram" />
          </div>
          <div class="full-width">
            <label class="text-category" for="equipment-gpu">GPU</label>
            <input id="equipment-gpu" class="input-category" formControlName="gpu" />
          </div>
        </div>
        <div class="mr-32 mid-width">
          <label class="text-category" for="equipment-storage">HD</label>
          <input id="equipment-storage" class="input-category" formControlName="storage" />
        </div>
      </form>
    </app-content-form>
  `,
})
export default class EquipmentPage implements OnInit, HasUnsavedChanges {
  readonly item = input<AdminEquipment | null>(null);
  readonly groupId = input.required<number>();

  private readonly group = inject(GroupService);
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
  private record = new RecordSave(null);

  ngOnInit(): void {
    const item = this.item();
    this.record = new RecordSave(item?.id ?? null);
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
    return this.flow.run(
      this.saving,
      async () => {
        const { gpu, ...specs } = this.form.getRawValue();
        const fields = { ...specs, gpu: gpu.trim() || undefined };
        await this.record.write(
          () => this.group.createEquipment({ ...fields, groupId: this.groupId() }),
          (id) => this.group.updateEquipment(id, fields),
        );
        this.form.markAsPristine();
      },
      editing ? "Equipo actualizado" : "Equipo agregado",
      "No se pudo guardar el equipo",
      EQUIPMENT_LIST,
    );
  }

  async remove(): Promise<void> {
    const id = this.record.savedId;
    if (id === null) return;
    if (!(await this.flow.confirmDelete("Eliminar equipo", "¿Estás seguro que deseas eliminar este equipo?"))) return;
    await this.flow.run(
      this.saving,
      async () => {
        await firstValueFrom(this.group.deleteEquipment(id));
        this.form.markAsPristine();
      },
      "Equipo eliminado",
      "No se pudo eliminar el equipo",
      EQUIPMENT_LIST,
    );
  }
}
