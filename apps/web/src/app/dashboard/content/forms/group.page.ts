import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { CONTENT_LOCALES, localeForm, localeLabel } from "@app/dashboard/forms/locale-form";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { GroupService } from "@app/shared/services/group.service";
import type { AdminGroup, AssetSlot } from "@gmcan/contracts/admin";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { requiredText } from "../../forms/text-fields";
import { LIST } from "../../paths";

type GroupSlot = AssetSlot<"research_group">;

@Component({
  selector: "app-group-page",
  imports: [ReactiveFormsModule, ContentFormComponent, ImageFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  template: `
    <app-content-form
      [backTo]="list"
      saveLabel="Guardar cambios"
      [deleteLabel]="null"
      [canSave]="valid() && !saving()"
      [busy]="saving()"
      (save)="save()"
    >
      <form [formGroup]="form" class="mt-24">
        <div class="flex-news mb-24">
          <app-image-field
            label="Logo del grupo"
            format="png"
            [current]="group().assets.header"
            (picked)="pick('header', $event)"
          />
          <app-image-field
            label="Logo en negativo"
            format="png"
            [current]="group().assets.footer"
            (picked)="pick('footer', $event)"
          />
        </div>
        <div class="flex-news">
          <div class="full-width mb-24 mr-32">
            <label class="text-category" for="group-email">Correo del grupo</label>
            <input id="group-email" class="input-category" type="email" formControlName="email" />
          </div>
          <div class="full-width mb-24">
            <label class="text-category" for="group-phone">Teléfono del grupo</label>
            <input id="group-phone" class="input-category" formControlName="phone" />
          </div>
        </div>
        @for (locale of locales; track locale) {
          <fieldset class="locale-section full-width" [formGroup]="form.controls.translations.controls[locale]!">
            <legend class="locale-title">{{ label(locale) }}</legend>
            <label class="text-category" [for]="locale + '-summary'">
              Presentación del grupo <span class="red-text">*</span>
            </label>
            <textarea class="input-category" [id]="locale + '-summary'" formControlName="summary"></textarea>
            <label class="text-category" [for]="locale + '-facilities'">Instalaciones y recursos</label>
            <textarea class="input-category" [id]="locale + '-facilities'" formControlName="facilities"></textarea>
            <label class="text-category" [for]="locale + '-publications'">Sección Publicaciones</label>
            <textarea
              class="input-category"
              [id]="locale + '-publications'"
              formControlName="publicationsSection"
            ></textarea>
            <label class="text-category" [for]="locale + '-projects'">Sección Proyectos</label>
            <textarea class="input-category" [id]="locale + '-projects'" formControlName="projectsSection"></textarea>
          </fieldset>
        }
      </form>
    </app-content-form>
  `,
})
export default class GroupPage implements OnInit, HasUnsavedChanges {
  readonly group = input.required<AdminGroup>();

  private readonly groups = inject(GroupService);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = LIST.content;

  readonly locales = CONTENT_LOCALES;
  readonly label = localeLabel;
  readonly form = new FormGroup({
    email: new FormControl("", { nonNullable: true, validators: [Validators.required, Validators.email] }),
    phone: requiredText(),
    translations: localeForm(() => ({
      summary: requiredText(),
      facilities: requiredText(),
      publicationsSection: requiredText(),
      projectsSection: requiredText(),
    })),
  });
  readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly saving = signal(false);
  private readonly images = new Map<GroupSlot, File>();

  ngOnInit(): void {
    const { email, phone, translations } = this.group();
    this.form.patchValue({ email, phone, translations });
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty || this.images.size > 0;
  }

  pick(slot: GroupSlot, file: File): void {
    this.images.set(slot, file);
  }

  save(): Promise<void> {
    const id = this.group().id;
    return this.flow.run(
      this.saving,
      async () => {
        await firstValueFrom(this.groups.updateGroup(id, this.form.getRawValue()));
        await Promise.all(
          [...this.images].map(async ([slot, file]) => {
            await firstValueFrom(this.groups.uploadAsset(id, slot, file));
            this.images.delete(slot);
          }),
        );
        this.form.markAsPristine();
      },
      "Grupo actualizado",
      "No se pudo guardar el grupo",
      LIST.content,
    );
  }
}
