import { ChangeDetectionStrategy, Component, DestroyRef, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { MatOption } from "@angular/material/core";
import { MatDialog } from "@angular/material/dialog";
import { MatFormField } from "@angular/material/form-field";
import { MatSelect } from "@angular/material/select";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { RichTextEditorComponent } from "@app/dashboard/components/rich-text-editor/rich-text-editor.component";
import { localeForm, localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminMethod } from "@gmcan/contracts/admin";
import { LOCALES, type Locale } from "@gmcan/contracts/locale";
import type { MethodGlyph, PublicMethod } from "@gmcan/contracts/public";
import { AdminMethodsApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { requiredText } from "../../forms/text-fields";
import { LIST } from "../../paths";
import { METHOD_GLYPH_OPTIONS } from "./glyph-options";
import { MethodPreviewDialog } from "./method-preview.dialog";

const METHOD_LIST = LIST.methods;

@Component({
  selector: "app-method-page",
  imports: [
    ReactiveFormsModule,
    ContentFormComponent,
    ImageFieldComponent,
    RichTextEditorComponent,
    MatFormField,
    MatOption,
    MatSelect,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./method.page.html",
})
export default class MethodPage implements OnInit, HasUnsavedChanges {
  readonly item = input<AdminMethod | null>(null);
  readonly groupId = input.required<number>();
  readonly software = input.required<NamedOption[]>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = METHOD_LIST;
  private readonly dialog = inject(MatDialog);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly form = localeForm(() => ({ name: requiredText(), summary: requiredText(), description: requiredText() }));
  readonly softwareIds = new FormControl<number[]>([], { nonNullable: true });
  readonly glyph = new FormControl<MethodGlyph | null>(null);
  readonly glyphOptions = METHOD_GLYPH_OPTIONS;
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
    const item = this.item();
    if (item) {
      this.form.patchValue(item.translations);
      this.softwareIds.setValue(item.softwareIds);
      this.glyph.setValue(item.glyph);
    }
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty || this.softwareIds.dirty || this.glyph.dirty || this.image() !== null;
  }

  pick(file: File): void {
    this.revokeImageUrl();
    this.image.set(file);
  }

  preview(locale: Locale): void {
    const fields = this.form.getRawValue()[locale];
    const selected = new Set(this.softwareIds.value);
    const method: PublicMethod = {
      id: this.item()?.id ?? 0,
      name: fields?.name ?? "",
      summary: fields?.summary ?? "",
      description: fields?.description ?? "",
      asset: this.previewImage(),
      glyph: this.glyph.value,
      lines: [],
      software: this.software().filter((program) => selected.has(program.id)),
    };
    this.dialog.open(MethodPreviewDialog, { width: "920px", maxWidth: "92vw", autoFocus: "dialog", data: method });
  }

  save(): Promise<void> {
    const editing = this.item() !== null;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const body = {
          translations: this.form.getRawValue(),
          glyph: this.glyph.value,
          softwareIds: this.softwareIds.value,
        };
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
    this.form.markAsPristine();
    this.softwareIds.markAsPristine();
    this.glyph.markAsPristine();
    this.image.set(null);
  }

  private revokeImageUrl(): void {
    if (this.imageUrl) URL.revokeObjectURL(this.imageUrl);
    this.imageUrl = null;
  }
}
