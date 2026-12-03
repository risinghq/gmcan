import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { localeForm, localeLabel } from "@app/dashboard/forms/locale-form";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminEvent, EventTranslation } from "@gmcan/contracts/admin";
import { LOCALES, type Translations, translationsBy } from "@gmcan/contracts/locale";
import { AdminEventsApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { requiredText } from "../forms/text-fields";
import { LIST } from "../paths";

const EVENT_LIST = LIST.events;

function trimmed({ name, city, country }: EventTranslation): EventTranslation {
  return { name: name.trim(), city: city.trim(), country: country.trim() };
}

function toTranslations(value: Translations<EventTranslation>): Translations<EventTranslation> {
  return translationsBy((locale) => trimmed(value[locale]));
}

@Component({
  selector: "app-event-page",
  imports: [ReactiveFormsModule, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../forms/content-form.scss",
  templateUrl: "./event.page.html",
})
export default class EventPage implements OnInit, HasUnsavedChanges {
  protected readonly list = EVENT_LIST;
  readonly item = input<AdminEvent | null>(null);

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly form = localeForm(() => ({ name: requiredText(), city: requiredText(), country: requiredText() }));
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
    const body = { translations: toTranslations(this.form.getRawValue()) };
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const id = this.item()?.id;
        if (id === undefined) await firstValueFrom(this.api.call(AdminEventsApi.endpoints.create, { body }));
        else await firstValueFrom(this.api.call(AdminEventsApi.endpoints.update, { params: { id }, body }));
        this.form.markAsPristine();
      },
      success: this.item() ? "Evento actualizado" : "Evento agregado",
      failure: "No se pudo guardar el evento",
      returnTo: EVENT_LIST,
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (!(await this.flow.confirmDelete("Eliminar evento", "¿Estás seguro que deseas eliminar este evento?"))) return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminEventsApi.endpoints.remove, { params: { id } }));
        this.form.markAsPristine();
      },
      success: "Evento eliminado",
      failure: "No se pudo eliminar el evento",
      returnTo: EVENT_LIST,
    });
  }
}
