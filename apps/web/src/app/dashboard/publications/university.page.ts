import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { applyEach, form, FormField, FormRoot } from "@angular/forms/signals";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { filled } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminUniversity } from "@gmcan/contracts/admin";
import { LOCALES, translationsBy } from "@gmcan/contracts/locale";
import { AdminUniversitiesApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { LIST } from "../paths";

const UNIVERSITY_LIST = LIST.universities;

@Component({
  selector: "app-university-page",
  imports: [FormRoot, FormField, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../forms/content-form.scss",
  templateUrl: "./university.page.html",
})
export default class UniversityPage implements HasUnsavedChanges {
  protected readonly list = UNIVERSITY_LIST;
  readonly item = input<AdminUniversity | null>(null);

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly edit = draft(() => this.item()?.translations ?? translationsBy(() => ({ name: "" })));
  readonly form = form(this.edit.value, (translations) => applyEach(translations, (fields) => filled(fields.name)));
  readonly saving = signal(false);

  isDirty(): boolean {
    return this.edit.changed();
  }

  save(): Promise<void> {
    const body = { translations: translationsBy((locale) => ({ name: this.form().value()[locale].name.trim() })) };
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const id = this.item()?.id;
        if (id === undefined) await firstValueFrom(this.api.call(AdminUniversitiesApi.endpoints.create, { body }));
        else await firstValueFrom(this.api.call(AdminUniversitiesApi.endpoints.update, { params: { id }, body }));
        this.edit.commit();
        this.form().reset();
      },
      success: this.item() ? "Universidad actualizada" : "Universidad agregada",
      failure: "No se pudo guardar la universidad",
      returnTo: UNIVERSITY_LIST,
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (!(await this.flow.confirmDelete("Eliminar universidad", "¿Estás seguro que deseas eliminar esta universidad?")))
      return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminUniversitiesApi.endpoints.remove, { params: { id } }));
        this.edit.commit();
        this.form().reset();
      },
      success: "Universidad eliminada",
      failure: "No se pudo eliminar la universidad",
      returnTo: UNIVERSITY_LIST,
    });
  }
}
