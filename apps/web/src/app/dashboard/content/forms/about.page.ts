import { Dialog } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from "@angular/core";
import { applyEach, form, FormField, FormRoot } from "@angular/forms/signals";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { openPreview } from "@app/dashboard/components/preview/preview-frame.component";
import { RichTextEditorComponent } from "@app/dashboard/components/rich-text-editor/rich-text-editor.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { filled } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminAbout } from "@gmcan/contracts/admin";
import { LOCALES, type Locale } from "@gmcan/contracts/locale";
import { AdminGroupApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { filledEach } from "../../forms/rules";
import { LIST } from "../../paths";
import { type AboutPreview, AboutPreviewDialog } from "./about-preview.dialog";
import { ServiceFieldsComponent, serviceRules } from "./service-fields.component";
import { TextListComponent } from "./text-list.component";

@Component({
  selector: "app-about-page",
  imports: [
    FormRoot,
    FormField,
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
export default class AboutPage implements HasUnsavedChanges {
  readonly about = input.required<AdminAbout>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = LIST.content;
  private readonly dialog = inject(Dialog);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly edit = draft(() => this.about().translations);
  readonly form = form(this.edit.value, (translations) =>
    applyEach(translations, (about) => {
      filled(about.lead);
      filled(about.description);
      filled(about.photoCaption);
      filledEach(about.objectives);
      filled(about.servicesLead);
      applyEach(about.services, serviceRules);
    }),
  );
  readonly image = signal<File | null>(null);
  readonly saving = signal(false);
  private imageUrl: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.revokeImageUrl());
  }

  isDirty(): boolean {
    return this.edit.changed() || this.image() !== null;
  }

  pick(file: File): void {
    this.revokeImageUrl();
    this.image.set(file);
  }

  preview(locale: Locale): void {
    const file = this.image();
    if (file && !this.imageUrl) this.imageUrl = URL.createObjectURL(file);
    const data: AboutPreview = {
      about: this.form().value()[locale],
      photo: file ? this.imageUrl : this.about().asset,
    };
    openPreview(this.dialog, AboutPreviewDialog, data);
  }

  save(): Promise<void> {
    const id = this.about().id;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(
          this.api.call(AdminGroupApi.endpoints.updateAbout, {
            params: { id },
            body: { translations: this.form().value() },
            file: this.image(),
          }),
        );
        this.edit.commit();
        this.form().reset();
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
