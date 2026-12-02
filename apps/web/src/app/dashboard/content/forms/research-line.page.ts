import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { MatOption } from "@angular/material/core";
import { MatFormField } from "@angular/material/form-field";
import { MatSelect } from "@angular/material/select";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { CONTENT_LOCALES, localeForm, localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ResearchLinesService } from "@app/dashboard/services/research-lines.service";
import { AssetService } from "@app/shared/services/asset.service";
import type { AdminResearchLine } from "@gmcan/contracts/admin";
import type { LineGlyph } from "@gmcan/contracts/public";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { RecordSave } from "../../forms/record-save";
import { requiredText, textList } from "../../forms/text-fields";
import { LIST } from "../../paths";
import { LINE_GLYPH_OPTIONS } from "./glyph-options";
import { TextListComponent } from "./text-list.component";

const RESEARCH_LINE_LIST = LIST.researchLines;

@Component({
  selector: "app-research-line-page",
  imports: [
    ReactiveFormsModule,
    ContentFormComponent,
    ImageFieldComponent,
    MatFormField,
    MatOption,
    MatSelect,
    TextListComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  template: `
    <app-content-form
      [backTo]="list"
      [saveLabel]="item() ? 'Guardar cambios' : 'Guardar línea'"
      [deleteLabel]="item() ? 'Eliminar línea' : null"
      [canSave]="valid() && !saving()"
      [busy]="saving()"
      (save)="save()"
      (remove)="remove()"
    >
      <form [formGroup]="form" class="mt-24">
        <div class="flex-news full-width">
          <div class="full-width mr-32">
            @for (locale of locales; track locale) {
              <fieldset class="locale-section" [formGroupName]="locale">
                <legend class="locale-title">{{ label(locale) }}</legend>
                <label class="text-category" [for]="locale + '-name'">
                  Nombre de línea <span class="red-text">*</span>
                </label>
                <input class="input-category" [id]="locale + '-name'" formControlName="name" />
                <label class="text-category" [for]="locale + '-description'">
                  Descripción <span class="red-text">*</span>
                </label>
                <textarea
                  class="input-category"
                  [id]="locale + '-description'"
                  formControlName="description"
                ></textarea>
                <label class="text-category" [for]="locale + '-systems'">
                  Sistemas estudiados <span class="red-text">*</span>
                </label>
                <input class="input-category" [id]="locale + '-systems'" formControlName="systems" />
                <app-text-list label="Temas de tesis abiertos" [list]="topics(locale)" />
              </fieldset>
            }
          </div>
          <app-image-field [current]="item()?.asset ?? null" (picked)="image.set($event)" />
        </div>
      </form>
      <div class="full-width mt-16">
        <div class="text-category" id="line-methods-label">Métodos que usa</div>
        <mat-form-field class="form-field">
          <mat-select [formControl]="methodIds" multiple aria-labelledby="line-methods-label">
            @for (method of methods(); track method.id) {
              <mat-option [value]="method.id">{{ method.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>
      <div class="full-width mt-16">
        <div class="text-category" id="line-glyph-label">Figura</div>
        <mat-form-field class="form-field">
          <mat-select [formControl]="glyph" aria-labelledby="line-glyph-label">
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
export default class ResearchLinePage implements OnInit, HasUnsavedChanges {
  readonly item = input<AdminResearchLine | null>(null);
  readonly groupId = input.required<number>();
  readonly methods = input.required<NamedOption[]>();

  private readonly lines = inject(ResearchLinesService);
  private readonly assets = inject(AssetService);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = RESEARCH_LINE_LIST;

  readonly locales = CONTENT_LOCALES;
  readonly label = localeLabel;
  readonly form = localeForm(() => ({
    name: requiredText(),
    description: requiredText(),
    systems: requiredText(),
    thesisTopics: textList([]),
  }));
  readonly methodIds = new FormControl<number[]>([], { nonNullable: true });
  readonly glyph = new FormControl<LineGlyph | null>(null);
  readonly glyphOptions = LINE_GLYPH_OPTIONS;
  readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly image = signal<File | null>(null);
  readonly saving = signal(false);
  private record = new RecordSave(null);

  ngOnInit(): void {
    const item = this.item();
    this.record = new RecordSave(item?.id ?? null);
    if (item) {
      for (const locale of CONTENT_LOCALES) {
        const topics = textList(item.translations[locale]?.thesisTopics ?? []);
        this.form.controls[locale]?.setControl("thesisTopics", topics, { emitEvent: false });
      }
      this.form.patchValue(item.translations);
      this.methodIds.setValue(item.methodIds);
      this.glyph.setValue(item.glyph);
    }
    this.form.updateValueAndValidity();
  }

  topics(locale: string) {
    return this.form.controls[locale]!.controls.thesisTopics;
  }

  isDirty(): boolean {
    return this.form.dirty || this.methodIds.dirty || this.glyph.dirty || this.image() !== null;
  }

  save(): Promise<void> {
    const editing = this.item() !== null;
    return this.flow.run(
      this.saving,
      async () => {
        const body = {
          translations: this.form.getRawValue(),
          glyph: this.glyph.value,
          methodIds: this.methodIds.value,
        };
        const id = await this.record.write(
          () => this.lines.create({ ...body, groupId: this.groupId() }),
          (savedId) => this.lines.update(savedId, body),
        );
        const image = this.image();
        if (image)
          await firstValueFrom(this.assets.put({ ownerType: "research_line", ownerId: id, slot: "photo" }, image));
        this.settle();
      },
      editing ? "Línea de investigación actualizada" : "Línea de investigación agregada",
      "No se pudo guardar la línea de investigación",
      RESEARCH_LINE_LIST,
    );
  }

  async remove(): Promise<void> {
    const id = this.record.savedId;
    if (id === null) return;
    if (
      !(await this.flow.confirmDelete(
        "Eliminar línea de investigación",
        "¿Estás seguro que deseas eliminar esta línea?",
      ))
    )
      return;
    await this.flow.run(
      this.saving,
      async () => {
        await firstValueFrom(this.lines.delete(id));
        this.settle();
      },
      "Línea de investigación eliminada",
      "No se pudo eliminar la línea de investigación",
      RESEARCH_LINE_LIST,
    );
  }

  private settle(): void {
    this.form.markAsPristine();
    this.methodIds.markAsPristine();
    this.glyph.markAsPristine();
    this.image.set(null);
  }
}
