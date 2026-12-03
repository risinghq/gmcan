import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import type { Journal } from "@gmcan/contracts/admin";
import { AdminJournalsApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { requiredText } from "../forms/text-fields";
import { LIST } from "../paths";

const JOURNAL_LIST = LIST.journals;

@Component({
  selector: "app-journal-page",
  imports: [ReactiveFormsModule, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../forms/content-form.scss",
  template: `
    <app-content-form
      [backTo]="list"
      [saveLabel]="item() ? 'Actualizar revista' : 'Guardar revista'"
      [deleteLabel]="item() ? 'Eliminar revista' : null"
      [canSave]="valid() && !saving()"
      [busy]="saving()"
      (save)="save()"
      (remove)="remove()"
    >
      <div class="fields">
        <div class="field">
          <label class="field-label required" for="journal-name">Nombre oficial de la revista</label>
          <input id="journal-name" class="field-control" [formControl]="name" />
        </div>
      </div>
    </app-content-form>
  `,
})
export default class JournalPage implements OnInit, HasUnsavedChanges {
  protected readonly list = JOURNAL_LIST;
  readonly item = input<Journal | null>(null);

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);

  readonly name = requiredText();
  readonly valid = toSignal(this.name.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly saving = signal(false);

  ngOnInit(): void {
    const item = this.item();
    if (item) this.name.setValue(item.name);
    this.name.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.name.dirty;
  }

  save(): Promise<void> {
    const body = { name: this.name.value.trim() };
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const id = this.item()?.id;
        if (id === undefined) await firstValueFrom(this.api.call(AdminJournalsApi.endpoints.create, { body }));
        else await firstValueFrom(this.api.call(AdminJournalsApi.endpoints.update, { params: { id }, body }));
        this.name.markAsPristine();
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
        this.name.markAsPristine();
      },
      success: "Revista eliminada",
      failure: "No se pudo eliminar la revista",
      returnTo: JOURNAL_LIST,
    });
  }
}
