import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { localeForm, localeLabel } from "@app/dashboard/forms/locale-form";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminUniversity } from "@gmcan/contracts/admin";
import { LOCALES } from "@gmcan/contracts/locale";
import { AdminUniversitiesApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { requiredText } from "../forms/text-fields";
import { LIST } from "../paths";

const UNIVERSITY_LIST = LIST.universities;

@Component({
  selector: "app-university-page",
  imports: [ReactiveFormsModule, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../forms/content-form.scss",
  templateUrl: "./university.page.html",
})
export default class UniversityPage implements OnInit, HasUnsavedChanges {
  protected readonly list = UNIVERSITY_LIST;
  readonly item = input<AdminUniversity | null>(null);

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly form = localeForm(() => ({ name: requiredText() }));
  readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly saving = signal(false);

  ngOnInit(): void {
    const item = this.item();
    if (item) this.form.patchValue(item.translations);
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty;
  }

  save(): Promise<void> {
    const body = { translations: this.form.getRawValue() };
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const id = this.item()?.id;
        if (id === undefined) await firstValueFrom(this.api.call(AdminUniversitiesApi.endpoints.create, { body }));
        else await firstValueFrom(this.api.call(AdminUniversitiesApi.endpoints.update, { params: { id }, body }));
        this.form.markAsPristine();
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
        this.form.markAsPristine();
      },
      success: "Universidad eliminada",
      failure: "No se pudo eliminar la universidad",
      returnTo: UNIVERSITY_LIST,
    });
  }
}
