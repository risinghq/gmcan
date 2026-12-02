import { ChangeDetectionStrategy, Component, DestroyRef, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormGroup, ReactiveFormsModule } from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { RichTextEditorComponent } from "@app/dashboard/components/rich-text-editor/rich-text-editor.component";
import { CONTENT_LOCALES, localeLabel } from "@app/dashboard/forms/locale-form";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { AssetService } from "@app/shared/services/asset.service";
import { GroupService } from "@app/shared/services/group.service";
import type { AboutTranslation, AdminAbout, Translations } from "@gmcan/contracts/admin";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { requiredText, textList } from "../../forms/text-fields";
import { LIST } from "../../paths";
import { type AboutPreview, AboutPreviewDialog } from "./about-preview.dialog";
import { ServiceFieldsComponent, serviceList } from "./service-fields.component";
import { TextListComponent } from "./text-list.component";

const EMPTY_ABOUT: AboutTranslation = {
  lead: "",
  description: "",
  photoCaption: "",
  objectives: [],
  servicesLead: "",
  services: [],
};

/** The lists vary in length, so each locale's group is built from the saved page rather than patched. */
function aboutForm(about: AboutTranslation) {
  return new FormGroup({
    lead: requiredText(about.lead),
    description: requiredText(about.description),
    photoCaption: requiredText(about.photoCaption),
    objectives: textList(about.objectives),
    servicesLead: requiredText(about.servicesLead),
    services: serviceList(about.services),
  });
}

type AboutForm = ReturnType<typeof aboutForm>;

@Component({
  selector: "app-about-page",
  imports: [
    ReactiveFormsModule,
    ContentFormComponent,
    ImageFieldComponent,
    RichTextEditorComponent,
    ServiceFieldsComponent,
    TextListComponent,
  ],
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
        <app-image-field label="Imagen del equipo" [current]="about().asset" (picked)="pick($event)" />
        @for (locale of locales; track locale) {
          @let group = form.controls[locale]!;
          <fieldset class="locale-section full-width" [formGroup]="group">
            <legend class="locale-title">{{ label(locale) }}</legend>
            <label class="text-category" [for]="locale + '-lead'"> Introducción <span class="red-text">*</span> </label>
            <textarea class="input-category" [id]="locale + '-lead'" formControlName="lead"></textarea>
            <div class="field-head">
              <div class="text-category" [id]="locale + '-description'">
                Descripción <span class="red-text">*</span>
              </div>
              <button type="button" class="field-action" (click)="preview(locale)">Vista previa</button>
            </div>
            <app-rich-text-editor formControlName="description" [labelledBy]="locale + '-description'" />
            <label class="text-category" [for]="locale + '-caption'">
              Pie de foto <span class="red-text">*</span>
            </label>
            <input class="input-category" [id]="locale + '-caption'" formControlName="photoCaption" />
            <fieldset class="mt-24">
              <legend class="text-category">Objetivos</legend>
              <app-text-list label="Objetivos" [list]="group.controls.objectives" />
            </fieldset>
            <fieldset class="mt-24">
              <legend class="text-category">Servicios</legend>
              <label class="text-category" [for]="locale + '-services-lead'">
                Introducción a los servicios <span class="red-text">*</span>
              </label>
              <textarea
                class="input-category"
                [id]="locale + '-services-lead'"
                formControlName="servicesLead"
              ></textarea>
              <app-service-fields [list]="group.controls.services" />
            </fieldset>
          </fieldset>
        }
      </form>
    </app-content-form>
  `,
})
export default class AboutPage implements OnInit, HasUnsavedChanges {
  readonly about = input.required<AdminAbout>();

  private readonly groups = inject(GroupService);
  private readonly assets = inject(AssetService);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = LIST.content;
  private readonly dialog = inject(MatDialog);

  readonly locales = CONTENT_LOCALES;
  readonly label = localeLabel;
  readonly form = new FormGroup<Record<string, AboutForm>>(
    Object.fromEntries(CONTENT_LOCALES.map((locale) => [locale, aboutForm(EMPTY_ABOUT)])),
  );
  readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly image = signal<File | null>(null);
  readonly saving = signal(false);
  private imageUrl: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.revokeImageUrl());
  }

  ngOnInit(): void {
    const { translations } = this.about();
    for (const locale of CONTENT_LOCALES) {
      this.form.setControl(locale, aboutForm(translations[locale] ?? EMPTY_ABOUT), { emitEvent: false });
    }
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty || this.image() !== null;
  }

  pick(file: File): void {
    this.revokeImageUrl();
    this.image.set(file);
  }

  preview(locale: string): void {
    const file = this.image();
    if (file && !this.imageUrl) this.imageUrl = URL.createObjectURL(file);
    const data: AboutPreview = {
      about: this.form.getRawValue()[locale] ?? EMPTY_ABOUT,
      photo: file ? this.imageUrl : this.about().asset,
    };
    this.dialog.open(AboutPreviewDialog, { width: "920px", maxWidth: "92vw", autoFocus: "dialog", data });
  }

  save(): Promise<void> {
    const id = this.about().id;
    return this.flow.run(
      this.saving,
      async () => {
        const translations: Translations<AboutTranslation> = this.form.getRawValue();
        await firstValueFrom(this.groups.updateAbout(id, { translations }));
        const image = this.image();
        if (image) await firstValueFrom(this.assets.put({ ownerType: "about", ownerId: id, slot: "photo" }, image));
        this.form.markAsPristine();
        this.image.set(null);
      },
      "Quiénes somos actualizado",
      "No se pudo guardar Quiénes somos",
      LIST.content,
    );
  }

  private revokeImageUrl(): void {
    if (this.imageUrl) URL.revokeObjectURL(this.imageUrl);
    this.imageUrl = null;
  }
}
