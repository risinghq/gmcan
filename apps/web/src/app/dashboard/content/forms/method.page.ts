import { ChangeDetectionStrategy, Component, DestroyRef, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { MatOption } from "@angular/material/core";
import { MatDialog } from "@angular/material/dialog";
import { MatFormField } from "@angular/material/form-field";
import { MatSelect } from "@angular/material/select";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { RichTextEditorComponent } from "@app/dashboard/components/rich-text-editor/rich-text-editor.component";
import { CONTENT_LOCALES, localeForm, localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { MethodsService } from "@app/dashboard/services/methods.service";
import { AssetService } from "@app/shared/services/asset.service";
import type { AdminMethod } from "@gmcan/contracts/admin";
import type { MethodGlyph, PublicMethod } from "@gmcan/contracts/public";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { RecordSave } from "../../forms/record-save";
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
  template: `
    <app-content-form
      [backTo]="list"
      [saveLabel]="item() ? 'Guardar cambios' : 'Guardar método'"
      [deleteLabel]="item() ? 'Eliminar método' : null"
      [canSave]="valid() && !saving()"
      [busy]="saving()"
      (save)="save()"
      (remove)="remove()"
    >
      <form [formGroup]="form" class="mt-24">
        <app-image-field [current]="item()?.asset ?? null" (picked)="pick($event)" />
        @for (locale of locales; track locale) {
          <fieldset class="locale-section full-width" [formGroupName]="locale">
            <legend class="locale-title">{{ label(locale) }}</legend>
            <label class="text-category" [for]="locale + '-name'">
              Nombre del método <span class="red-text">*</span>
            </label>
            <input class="input-category" [id]="locale + '-name'" formControlName="name" />
            <label class="text-category" [for]="locale + '-summary'"> Resumen <span class="red-text">*</span> </label>
            <textarea class="input-category" [id]="locale + '-summary'" formControlName="summary"></textarea>
            <div class="field-head">
              <div class="text-category" [id]="locale + '-description'">Fundamento <span class="red-text">*</span></div>
              <button type="button" class="field-action" (click)="preview(locale)">Vista previa</button>
            </div>
            <app-rich-text-editor formControlName="description" [labelledBy]="locale + '-description'" />
          </fieldset>
        }
      </form>
      <div class="full-width mt-16">
        <div class="text-category" id="method-software-label">Programas</div>
        <mat-form-field class="form-field">
          <mat-select [formControl]="softwareIds" multiple aria-labelledby="method-software-label">
            @for (program of software(); track program.id) {
              <mat-option [value]="program.id">{{ program.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>
      <div class="full-width mt-16">
        <div class="text-category" id="method-glyph-label">Figura</div>
        <mat-form-field class="form-field">
          <mat-select [formControl]="glyph" aria-labelledby="method-glyph-label">
            <mat-option [value]="null">Sin figura</mat-option>
            @for (option of glyphOptions; track option.value) {
              <mat-option [value]="option.value">{{ option.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>
    </app-content-form>
  `,
})
export default class MethodPage implements OnInit, HasUnsavedChanges {
  readonly item = input<AdminMethod | null>(null);
  readonly groupId = input.required<number>();
  readonly software = input.required<NamedOption[]>();

  private readonly methods = inject(MethodsService);
  private readonly assets = inject(AssetService);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = METHOD_LIST;
  private readonly dialog = inject(MatDialog);

  readonly locales = CONTENT_LOCALES;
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
  private record = new RecordSave(null);
  private imageUrl: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.revokeImageUrl());
  }

  ngOnInit(): void {
    const item = this.item();
    this.record = new RecordSave(item?.id ?? null);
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

  preview(locale: string): void {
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
    return this.flow.run(
      this.saving,
      async () => {
        const body = {
          translations: this.form.getRawValue(),
          glyph: this.glyph.value,
          softwareIds: this.softwareIds.value,
        };
        const id = await this.record.write(
          () => this.methods.create({ ...body, groupId: this.groupId() }),
          (savedId) => this.methods.update(savedId, body),
        );
        const image = this.image();
        if (image) await firstValueFrom(this.assets.put({ ownerType: "method", ownerId: id, slot: "photo" }, image));
        this.settle();
      },
      editing ? "Método actualizado" : "Método agregado",
      "No se pudo guardar el método",
      METHOD_LIST,
    );
  }

  async remove(): Promise<void> {
    const id = this.record.savedId;
    if (id === null) return;
    if (!(await this.flow.confirmDelete("Eliminar método", "¿Estás seguro que deseas eliminar este método?"))) return;
    await this.flow.run(
      this.saving,
      async () => {
        await firstValueFrom(this.methods.delete(id));
        this.settle();
      },
      "Método eliminado",
      "No se pudo eliminar el método",
      METHOD_LIST,
    );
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
