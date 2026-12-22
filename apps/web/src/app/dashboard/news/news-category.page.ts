import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { applyEach, form, FormField, FormRoot } from "@angular/forms/signals";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { filled } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminNewsKind } from "@gmcan/contracts/admin";
import { LOCALES, translationsBy } from "@gmcan/contracts/locale";
import { AdminNewsKindsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { LIST } from "../paths";

const CATEGORY_LIST = LIST.newsCategories;

@Component({
  selector: "app-news-category-page",
  imports: [FormRoot, FormField, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../forms/content-form.scss",
  templateUrl: "./news-category.page.html",
})
export default class NewsCategoryPage implements HasUnsavedChanges {
  protected readonly list = CATEGORY_LIST;
  readonly item = input<AdminNewsKind | null>(null);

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
        if (id === undefined) await firstValueFrom(this.api.call(AdminNewsKindsApi.endpoints.create, { body }));
        else await firstValueFrom(this.api.call(AdminNewsKindsApi.endpoints.update, { params: { id }, body }));
        this.edit.commit();
        this.form().reset();
      },
      success: this.item() ? "Categoría actualizada" : "Categoría agregada",
      failure: "No se pudo guardar la categoría",
      returnTo: CATEGORY_LIST,
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (!(await this.flow.confirmDelete("Eliminar categoría", "¿Estás seguro que deseas eliminar esta categoría?")))
      return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminNewsKindsApi.endpoints.remove, { params: { id } }));
        this.edit.commit();
        this.form().reset();
      },
      success: "Categoría eliminada",
      failure: "No se pudo eliminar la categoría",
      returnTo: CATEGORY_LIST,
    });
  }
}
