import { Dialog } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, DestroyRef, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormGroup, ReactiveFormsModule } from "@angular/forms";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { openPreview } from "@app/dashboard/components/preview/preview-frame.component";
import { RichTextEditorComponent } from "@app/dashboard/components/rich-text-editor/rich-text-editor.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import type { AboutTranslation, AdminAbout } from "@gmcan/contracts/admin";
import { LOCALES, type Locale, type Translations, translationsBy } from "@gmcan/contracts/locale";
import { AdminGroupApi } from "@gmcan/contracts/routes";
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
  templateUrl: "./about.page.html",
})
export default class AboutPage implements OnInit, HasUnsavedChanges {
  readonly about = input.required<AdminAbout>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = LIST.content;
  private readonly dialog = inject(Dialog);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly form = new FormGroup(translationsBy(() => aboutForm(EMPTY_ABOUT)));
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
    for (const locale of LOCALES) {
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

  preview(locale: Locale): void {
    const file = this.image();
    if (file && !this.imageUrl) this.imageUrl = URL.createObjectURL(file);
    const data: AboutPreview = {
      about: this.form.getRawValue()[locale] ?? EMPTY_ABOUT,
      photo: file ? this.imageUrl : this.about().asset,
    };
    openPreview(this.dialog, AboutPreviewDialog, data);
  }

  save(): Promise<void> {
    const id = this.about().id;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const translations: Translations<AboutTranslation> = this.form.getRawValue();
        await firstValueFrom(
          this.api.call(AdminGroupApi.endpoints.updateAbout, {
            params: { id },
            body: { translations },
            file: this.image(),
          }),
        );
        this.form.markAsPristine();
        this.image.set(null);
      },
      success: "Quiénes somos actualizado",
      failure: "No se pudo guardar Quiénes somos",
      returnTo: LIST.content,
    });
  }

  private revokeImageUrl(): void {
    if (this.imageUrl) URL.revokeObjectURL(this.imageUrl);
    this.imageUrl = null;
  }
}
