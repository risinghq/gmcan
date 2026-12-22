import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { form, FormField } from "@angular/forms/signals";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { filled } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminJournal } from "@gmcan/contracts/admin";
import { AdminJournalsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { LIST } from "../paths";

const JOURNAL_LIST = LIST.journals;

@Component({
  selector: "app-journal-page",
  imports: [FormField, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../forms/content-form.scss",
  template: `
    <app-content-form
      [backTo]="list"
      [saveLabel]="item() ? 'Actualizar revista' : 'Guardar revista'"
      [deleteLabel]="item() ? 'Eliminar revista' : null"
      [deleteBlocked]="item()?.inUse ? 'Hay artículos publicados en esta revista.' : null"
      [canSave]="name().valid() && isDirty() && !saving()"
      [busy]="saving()"
      (save)="save()"
      (remove)="remove()"
    >
      <div class="fields">
        <div class="field">
          <label class="field-label required" for="journal-name">Nombre oficial de la revista</label>
          <input id="journal-name" class="field-control" [formField]="name" />
        </div>
      </div>
    </app-content-form>
  `,
})
export default class JournalPage implements HasUnsavedChanges {
  protected readonly list = JOURNAL_LIST;
  readonly item = input<AdminJournal | null>(null);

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
        if (id === undefined) await firstValueFrom(this.api.call(AdminJournalsApi.endpoints.create, { body }));
        else await firstValueFrom(this.api.call(AdminJournalsApi.endpoints.update, { params: { id }, body }));
        this.edit.commit();
        this.name().reset();
      },
      success: this.item() ? "Revista actualizada" : "Revista agregada",
      failure: "No se pudo guardar la revista",
      returnTo: JOURNAL_LIST,
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (!(await this.flow.confirmDelete("Eliminar revista", "¿Estás seguro que deseas eliminar esta revista?"))) return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminJournalsApi.endpoints.remove, { params: { id } }));
        this.edit.commit();
        this.name().reset();
      },
      success: "Revista eliminada",
      failure: "No se pudo eliminar la revista",
      returnTo: JOURNAL_LIST,
    });
  }
}
