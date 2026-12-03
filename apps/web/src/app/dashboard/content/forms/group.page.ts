import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { localeForm, localeLabel } from "@app/dashboard/forms/locale-form";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { GroupService } from "@app/shared/services/group.service";
import type { AdminGroup, AssetSlot } from "@gmcan/contracts/admin";
import { LOCALES } from "@gmcan/contracts/locale";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { requiredText } from "../../forms/text-fields";
import { LIST } from "../../paths";

type GroupSlot = AssetSlot<"research_group">;

@Component({
  selector: "app-group-page",
  imports: [ReactiveFormsModule, ContentFormComponent, ImageFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./group.page.html",
})
export default class GroupPage implements OnInit, HasUnsavedChanges {
  readonly group = input.required<AdminGroup>();

  private readonly groups = inject(GroupService);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = LIST.content;

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly form = new FormGroup({
    email: new FormControl("", { nonNullable: true, validators: [Validators.required, Validators.email] }),
    phone: requiredText(),
    translations: localeForm(() => ({
      summary: requiredText(),
      facilities: requiredText(),
      publicationsSection: requiredText(),
      projectsSection: requiredText(),
    })),
  });
  readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly saving = signal(false);
  private readonly images = new Map<GroupSlot, File>();

  ngOnInit(): void {
    const { email, phone, translations } = this.group();
    this.form.patchValue({ email, phone, translations });
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty || this.images.size > 0;
  }

  pick(slot: GroupSlot, file: File): void {
    this.images.set(slot, file);
  }

  save(): Promise<void> {
    const id = this.group().id;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.groups.updateGroup(id, this.form.getRawValue()));
        await Promise.all(
          [...this.images].map(async ([slot, file]) => {
            await firstValueFrom(this.groups.uploadAsset(id, slot, file));
            this.images.delete(slot);
          }),
        );
        this.form.markAsPristine();
      },
      success: "Grupo actualizado",
      failure: "No se pudo guardar el grupo",
      returnTo: LIST.content,
    });
  }
}
