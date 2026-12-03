import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormGroup, ReactiveFormsModule } from "@angular/forms";
import { localeForm, localeLabel } from "@app/dashboard/forms/locale-form";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminSoftware } from "@gmcan/contracts/admin";
import { LOCALES } from "@gmcan/contracts/locale";
import { LinkSchema } from "@gmcan/contracts/public";
import { AdminSoftwareApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { optionalText, requiredText } from "../../forms/text-fields";
import { LIST } from "../../paths";

const SOFTWARE_LIST = LIST.software;

@Component({
  selector: "app-software-page",
  imports: [ReactiveFormsModule, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./software.page.html",
})
export default class SoftwarePage implements OnInit, HasUnsavedChanges {
  readonly item = input<AdminSoftware | null>(null);
  readonly groupId = input.required<number>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = SOFTWARE_LIST;

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly form = new FormGroup({
    translations: localeForm(() => ({ name: requiredText(), description: requiredText() })),
    moreInfo: optionalText(LinkSchema),
  });
  readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly saving = signal(false);

  ngOnInit(): void {
    const item = this.item();
    if (item) {
      this.form.patchValue({ translations: item.translations, moreInfo: item.moreInfo ?? "" });
    }
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty;
  }

  save(): Promise<void> {
    const editing = this.item() !== null;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const { translations, moreInfo } = this.form.getRawValue();
        const body = { translations, moreInfo: moreInfo.trim() || null };
        const id = this.item()?.id;
        if (id === undefined)
          await firstValueFrom(
            this.api.call(AdminSoftwareApi.endpoints.create, { body: { ...body, groupId: this.groupId() } }),
          );
        else await firstValueFrom(this.api.call(AdminSoftwareApi.endpoints.update, { params: { id }, body }));
        this.settle();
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
        this.settle();
      },
      success: "Software eliminado",
      failure: "No se pudo eliminar el software",
      returnTo: SOFTWARE_LIST,
    });
  }

  private settle(): void {
    this.form.markAsPristine();
  }
}
