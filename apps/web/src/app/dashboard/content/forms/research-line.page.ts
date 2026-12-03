import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { MatOption } from "@angular/material/core";
import { MatFormField } from "@angular/material/form-field";
import { MatSelect } from "@angular/material/select";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { localeForm, localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminResearchLine } from "@gmcan/contracts/admin";
import { LOCALES, type Locale } from "@gmcan/contracts/locale";
import type { LineGlyph } from "@gmcan/contracts/public";
import { AdminResearchLinesApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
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
  templateUrl: "./research-line.page.html",
})
export default class ResearchLinePage implements OnInit, HasUnsavedChanges {
  readonly item = input<AdminResearchLine | null>(null);
  readonly groupId = input.required<number>();
  readonly methods = input.required<NamedOption[]>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = RESEARCH_LINE_LIST;

  readonly locales = LOCALES;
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

  ngOnInit(): void {
    const item = this.item();
    if (item) {
      for (const locale of LOCALES) {
        const topics = textList(item.translations[locale]?.thesisTopics ?? []);
        this.form.controls[locale]?.setControl("thesisTopics", topics, { emitEvent: false });
      }
      this.form.patchValue(item.translations);
      this.methodIds.setValue(item.methodIds);
      this.glyph.setValue(item.glyph);
    }
    this.form.updateValueAndValidity();
  }

  topics(locale: Locale) {
    return this.form.controls[locale]!.controls.thesisTopics;
  }

  isDirty(): boolean {
    return this.form.dirty || this.methodIds.dirty || this.glyph.dirty || this.image() !== null;
  }

  save(): Promise<void> {
    const editing = this.item() !== null;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const body = {
          translations: this.form.getRawValue(),
          glyph: this.glyph.value,
          methodIds: this.methodIds.value,
        };
        const image = this.image();
        const id = this.item()?.id;
        if (id === undefined)
          await firstValueFrom(
            this.api.call(AdminResearchLinesApi.endpoints.create, {
              body: { ...body, groupId: this.groupId() },
              file: image,
            }),
          );
        else
          await firstValueFrom(
            this.api.call(AdminResearchLinesApi.endpoints.update, { params: { id }, body, file: image }),
          );
        this.settle();
      },
      success: editing ? "Línea de investigación actualizada" : "Línea de investigación agregada",
      failure: "No se pudo guardar la línea de investigación",
      returnTo: RESEARCH_LINE_LIST,
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (
      !(await this.flow.confirmDelete(
        "Eliminar línea de investigación",
        "¿Estás seguro que deseas eliminar esta línea?",
      ))
    )
      return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminResearchLinesApi.endpoints.remove, { params: { id } }));
        this.settle();
      },
      success: "Línea de investigación eliminada",
      failure: "No se pudo eliminar la línea de investigación",
      returnTo: RESEARCH_LINE_LIST,
    });
  }

  private settle(): void {
    this.form.markAsPristine();
    this.methodIds.markAsPristine();
    this.glyph.markAsPristine();
    this.image.set(null);
  }
}
