import { Dialog } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from "@angular/core";
import { applyEach, form, FormField, FormRoot } from "@angular/forms/signals";
import { CheckGroupComponent } from "@app/dashboard/components/check-group.component";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { openPreview } from "@app/dashboard/components/preview/preview-frame.component";
import { RichTextEditorComponent } from "@app/dashboard/components/rich-text-editor/rich-text-editor.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { filled } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminMethod } from "@gmcan/contracts/admin";
import { LOCALES, type Locale, translationsBy } from "@gmcan/contracts/locale";
import type { PublicMethod } from "@gmcan/contracts/public";
import { AdminMethodsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { LIST } from "../../paths";
import { glyphOf, METHOD_GLYPH_OPTIONS } from "./glyph-options";
import { MethodPreviewDialog } from "./method-preview.dialog";

const METHOD_LIST = LIST.methods;

interface MethodFields {
  translations: AdminMethod["translations"];
  softwareIds: number[];
  glyph: string;
}

function fieldsOf(item: AdminMethod | null): MethodFields {
  return {
    translations: item?.translations ?? translationsBy(() => ({ name: "", summary: "", description: "" })),
    softwareIds: item?.softwareIds ?? [],
    glyph: item?.glyph ?? "",
  };
}

@Component({
  selector: "app-method-page",
  imports: [
    FormRoot,
    FormField,
    ContentFormComponent,
    ImageFieldComponent,
    RichTextEditorComponent,
    CheckGroupComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./method.page.html",
})
export default class MethodPage implements HasUnsavedChanges {
  readonly item = input<AdminMethod | null>(null);
  readonly groupId = input.required<number>();
  readonly software = input.required<NamedOption[]>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = METHOD_LIST;
  private readonly dialog = inject(Dialog);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly glyphOptions = METHOD_GLYPH_OPTIONS;
  readonly edit = draft(() => fieldsOf(this.item()));
  readonly form = form(this.edit.value, (method) =>
    applyEach(method.translations, (translation) => {
      filled(translation.name);
      filled(translation.summary);
      filled(translation.description);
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
    const { translations, softwareIds, glyph } = this.form().value();
    const selected = new Set(softwareIds);
    const method: PublicMethod = {
      id: this.item()?.id ?? 0,
      ...translations[locale],
      asset: this.previewImage(),
      glyph: glyphOf(METHOD_GLYPH_OPTIONS, glyph),
      lines: [],
      software: this.software().filter((program) => selected.has(program.id)),
    };
    openPreview(this.dialog, MethodPreviewDialog, method);
  }

  save(): Promise<void> {
    const editing = this.item() !== null;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const { translations, softwareIds, glyph } = this.form().value();
        const body = { translations, softwareIds, glyph: glyphOf(METHOD_GLYPH_OPTIONS, glyph) };
        const image = this.image();
        const id = this.item()?.id;
        if (id === undefined)
          await firstValueFrom(
            this.api.call(AdminMethodsApi.endpoints.create, {
              body: { ...body, groupId: this.groupId() },
              file: image,
            }),
          );
        else
          await firstValueFrom(this.api.call(AdminMethodsApi.endpoints.update, { params: { id }, body, file: image }));
        this.settle();
      },
      success: editing ? "Método actualizado" : "Método agregado",
      failure: "No se pudo guardar el método",
      returnTo: METHOD_LIST,
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (!(await this.flow.confirmDelete("Eliminar método", "¿Estás seguro que deseas eliminar este método?"))) return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminMethodsApi.endpoints.remove, { params: { id } }));
        this.settle();
      },
      success: "Método eliminado",
      failure: "No se pudo eliminar el método",
      returnTo: METHOD_LIST,
    });
  }

  private previewImage(): string | null {
    const file = this.image();
    if (!file) return this.item()?.asset ?? null;
    this.imageUrl ??= URL.createObjectURL(file);
    return this.imageUrl;
  }

  private settle(): void {
    this.edit.commit();
    this.form().reset();
    this.image.set(null);
  }

  private revokeImageUrl(): void {
    if (this.imageUrl) URL.revokeObjectURL(this.imageUrl);
    this.imageUrl = null;
  }
}
