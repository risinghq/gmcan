import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { applyEach, form, FormField, FormRoot } from "@angular/forms/signals";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { filled } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminSoftware } from "@gmcan/contracts/admin";
import { LOCALES, translationsBy } from "@gmcan/contracts/locale";
import { LinkSchema } from "@gmcan/contracts/public";
import { AdminSoftwareApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { blankOr, blankToNull } from "../../forms/rules";
import { LIST } from "../../paths";

const SOFTWARE_LIST = LIST.software;

function fieldsOf(item: AdminSoftware | null) {
  return {
    translations: item?.translations ?? translationsBy(() => ({ name: "", description: "" })),
    moreInfo: item?.moreInfo ?? "",
  };
}

@Component({
  selector: "app-software-page",
  imports: [FormRoot, FormField, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./software.page.html",
})
export default class SoftwarePage implements HasUnsavedChanges {
  readonly item = input<AdminSoftware | null>(null);
  readonly groupId = input.required<number>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = SOFTWARE_LIST;

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly edit = draft(() => fieldsOf(this.item()));
  readonly form = form(this.edit.value, (software) => {
    applyEach(software.translations, (translation) => {
      filled(translation.name);
      filled(translation.description);
    });
    blankOr(software.moreInfo, LinkSchema);
  });
  readonly saving = signal(false);

  isDirty(): boolean {
    return this.edit.changed();
  }

  save(): Promise<void> {
    const editing = this.item() !== null;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const { translations, moreInfo } = this.form().value();
        const body = { translations, moreInfo: blankToNull(moreInfo) };
        const id = this.item()?.id;
        if (id === undefined)
          await firstValueFrom(
            this.api.call(AdminSoftwareApi.endpoints.create, { body: { ...body, groupId: this.groupId() } }),
          );
        else await firstValueFrom(this.api.call(AdminSoftwareApi.endpoints.update, { params: { id }, body }));
        this.edit.commit();
        this.form().reset();
      },
      success: editing ? "Software actualizado" : "Software agregado",
      failure: "No se pudo guardar el software",
      returnTo: SOFTWARE_LIST,
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (!(await this.flow.confirmDelete("Eliminar software", "¿Estás seguro que deseas eliminar este software?")))
      return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminSoftwareApi.endpoints.remove, { params: { id } }));
        this.edit.commit();
        this.form().reset();
      },
      success: "Software eliminado",
      failure: "No se pudo eliminar el software",
      returnTo: SOFTWARE_LIST,
    });
  }
}
