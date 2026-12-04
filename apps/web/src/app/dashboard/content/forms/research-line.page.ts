import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { applyEach, form, FormField, FormRoot } from "@angular/forms/signals";
import { CheckGroupComponent } from "@app/dashboard/components/check-group.component";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { filled } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminResearchLine } from "@gmcan/contracts/admin";
import { LOCALES, translationsBy } from "@gmcan/contracts/locale";
import { AdminResearchLinesApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { filledEach } from "../../forms/rules";
import { LIST } from "../../paths";
import { glyphOf, LINE_GLYPH_OPTIONS } from "./glyph-options";
import { TextListComponent } from "./text-list.component";

const RESEARCH_LINE_LIST = LIST.researchLines;

interface LineFields {
  translations: AdminResearchLine["translations"];
  methodIds: number[];
  glyph: string;
}

function fieldsOf(item: AdminResearchLine | null): LineFields {
  return {
    translations:
      item?.translations ?? translationsBy(() => ({ name: "", description: "", systems: "", thesisTopics: [] })),
    methodIds: item?.methodIds ?? [],
    glyph: item?.glyph ?? "",
  };
}

@Component({
  selector: "app-research-line-page",
  imports: [FormRoot, FormField, ContentFormComponent, ImageFieldComponent, CheckGroupComponent, TextListComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./research-line.page.html",
})
export default class ResearchLinePage implements HasUnsavedChanges {
  readonly item = input<AdminResearchLine | null>(null);
  readonly groupId = input.required<number>();
  readonly methods = input.required<NamedOption[]>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = RESEARCH_LINE_LIST;

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly glyphOptions = LINE_GLYPH_OPTIONS;
  readonly edit = draft(() => fieldsOf(this.item()));
  readonly form = form(this.edit.value, (line) =>
    applyEach(line.translations, (translation) => {
      filled(translation.name);
      filled(translation.description);
      filled(translation.systems);
      filledEach(translation.thesisTopics);
    }),
  );
  readonly image = signal<File | null>(null);
  readonly saving = signal(false);

  isDirty(): boolean {
    return this.edit.changed() || this.image() !== null;
  }

  save(): Promise<void> {
    const editing = this.item() !== null;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const { translations, methodIds, glyph } = this.form().value();
        const body = { translations, methodIds, glyph: glyphOf(LINE_GLYPH_OPTIONS, glyph) };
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
    this.edit.commit();
    this.form().reset();
    this.image.set(null);
  }
}
