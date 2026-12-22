import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { form, FormField } from "@angular/forms/signals";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { filled } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminFundingSource } from "@gmcan/contracts/admin";
import { AdminFundingSourcesApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { LIST } from "../../paths";

const FUNDING_LIST = LIST.fundingSources;

@Component({
  selector: "app-funding-source-page",
  imports: [FormField, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  template: `
    <app-content-form
      [backTo]="list"
      [saveLabel]="item() ? 'Actualizar fuente' : 'Guardar fuente'"
      [deleteLabel]="item() ? 'Eliminar fuente' : null"
      [deleteBlocked]="item()?.inUse ? 'Hay proyectos con esta fuente de financiamiento.' : null"
      [canSave]="name().valid() && isDirty() && !saving()"
      [busy]="saving()"
      (save)="save()"
      (remove)="remove()"
    >
      <div class="fields">
        <div class="field">
          <label class="field-label required" for="funding-name">Nombre de la fuente</label>
          <input id="funding-name" class="field-control" [formField]="name" />
        </div>
      </div>
    </app-content-form>
  `,
})
export default class FundingSourcePage implements HasUnsavedChanges {
  protected readonly list = FUNDING_LIST;
  readonly item = input<AdminFundingSource | null>(null);

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);

  readonly edit = draft(() => this.item()?.name ?? "");
  readonly name = form(this.edit.value, (path) => filled(path));
  readonly saving = signal(false);

  isDirty(): boolean {
    return this.edit.changed();
  }

  save(): Promise<void> {
    const body = { name: this.name().value().trim() };
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const id = this.item()?.id;
        if (id === undefined) await firstValueFrom(this.api.call(AdminFundingSourcesApi.endpoints.create, { body }));
        else await firstValueFrom(this.api.call(AdminFundingSourcesApi.endpoints.update, { params: { id }, body }));
        this.edit.commit();
        this.name().reset();
      },
      success: this.item() ? "Fuente actualizada" : "Fuente agregada",
      failure: "No se pudo guardar la fuente",
      returnTo: FUNDING_LIST,
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (
      !(await this.flow.confirmDelete(
        "Eliminar fuente",
        "¿Estás seguro que deseas eliminar esta fuente de financiamiento?",
      ))
    )
      return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminFundingSourcesApi.endpoints.remove, { params: { id } }));
        this.edit.commit();
        this.name().reset();
      },
      success: "Fuente eliminada",
      failure: "No se pudo eliminar la fuente",
      returnTo: FUNDING_LIST,
    });
  }
}
