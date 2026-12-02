import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormGroup, ReactiveFormsModule } from "@angular/forms";
import { CONTENT_LOCALES, localeForm, localeLabel } from "@app/dashboard/forms/locale-form";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { GroupService } from "@app/shared/services/group.service";
import type { AdminSoftware } from "@gmcan/contracts/admin";
import { LinkSchema } from "@gmcan/contracts/public";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { RecordSave } from "../../forms/record-save";
import { optionalText, requiredText } from "../../forms/text-fields";
import { LIST } from "../../paths";

const SOFTWARE_LIST = LIST.software;

@Component({
  selector: "app-software-page",
  imports: [ReactiveFormsModule, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  template: `
    <app-content-form
      [backTo]="list"
      [saveLabel]="item() ? 'Guardar cambios' : 'Guardar software'"
      [deleteLabel]="item() ? 'Eliminar software' : null"
      [canSave]="valid() && !saving()"
      [busy]="saving()"
      (save)="save()"
      (remove)="remove()"
    >
      <form [formGroup]="form" class="mt-24 mb-32">
        @for (locale of locales; track locale) {
          <fieldset class="locale-section full-width" [formGroup]="form.controls.translations.controls[locale]!">
            <legend class="locale-title">{{ label(locale) }}</legend>
            <label class="text-category" [for]="locale + '-name'">
              Nombre del software <span class="red-text">*</span>
            </label>
            <input class="input-category" [id]="locale + '-name'" formControlName="name" />
            <label class="text-category" [for]="locale + '-description'">Descripción</label>
            <textarea class="input-category" [id]="locale + '-description'" formControlName="description"></textarea>
          </fieldset>
        }
        <div class="full-width">
          <label class="text-category" for="software-link">Enlace</label>
          <input
            id="software-link"
            class="input-category"
            type="url"
            formControlName="moreInfo"
            placeholder="https://"
            [class.invalid-error]="form.controls.moreInfo.invalid"
          />
        </div>
      </form>
    </app-content-form>
  `,
})
export default class SoftwarePage implements OnInit, HasUnsavedChanges {
  readonly item = input<AdminSoftware | null>(null);
  readonly groupId = input.required<number>();

  private readonly group = inject(GroupService);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = SOFTWARE_LIST;

  readonly locales = CONTENT_LOCALES;
  readonly label = localeLabel;
  readonly form = new FormGroup({
    translations: localeForm(() => ({ name: requiredText(), description: requiredText() })),
    moreInfo: optionalText(LinkSchema),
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
      this.form.patchValue({ translations: item.translations, moreInfo: item.moreInfo ?? "" });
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
        const { translations, moreInfo } = this.form.getRawValue();
        const body = { translations, moreInfo: moreInfo.trim() || null };
        await this.record.write(
          () => this.group.createSoftware({ ...body, groupId: this.groupId() }),
          (id) => this.group.updateSoftware(id, body),
        );
        this.settle();
      },
      editing ? "Software actualizado" : "Software agregado",
      "No se pudo guardar el software",
      SOFTWARE_LIST,
    );
  }

  async remove(): Promise<void> {
    const id = this.record.savedId;
    if (id === null) return;
    if (!(await this.flow.confirmDelete("Eliminar software", "¿Estás seguro que deseas eliminar este software?")))
      return;
    await this.flow.run(
      this.saving,
      async () => {
        await firstValueFrom(this.group.deleteSoftware(id));
        this.settle();
      },
      "Software eliminado",
      "No se pudo eliminar el software",
      SOFTWARE_LIST,
    );
  }

  private settle(): void {
    this.form.markAsPristine();
  }
}
