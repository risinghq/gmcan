import { ChangeDetectionStrategy, Component, type OnInit, computed, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { MatOption } from "@angular/material/core";
import { MatFormField } from "@angular/material/form-field";
import { MatSelect } from "@angular/material/select";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { PublishabilityChipComponent } from "@app/dashboard/members/publishability/chip.component";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import type { AdminMember } from "@gmcan/contracts/admin";
import { PASSWORD_MIN_LENGTH } from "@gmcan/contracts/formats";
import { AdminMembersApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { MemberFieldsComponent } from "./member-fields.component";
import { memberForm, memberValue, toMemberWrite } from "./member-form";
import { memberListUrl, memberStatusOf } from "./member-status";

@Component({
  selector: "app-member-edit-page",
  imports: [
    ReactiveFormsModule,
    ContentFormComponent,
    MemberFieldsComponent,
    PublishabilityChipComponent,
    MatFormField,
    MatSelect,
    MatOption,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ["../forms/content-form.scss", "./member.page.scss"],
  templateUrl: "./member.page.html",
})
export default class MemberPage implements OnInit, HasUnsavedChanges {
  readonly item = input<AdminMember | null>(null);

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  readonly lookup = inject(LookupService);

  readonly minPassword = PASSWORD_MIN_LENGTH;
  readonly form = memberForm();
  readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly backTo = computed(() => memberListUrl(memberStatusOf(this.item()?.isActive ?? 1)));
  readonly image = signal<File | null>(null);
  readonly emailTaken = signal(false);
  readonly saving = signal(false);

  ngOnInit(): void {
    const item = this.item();
    if (item) {
      this.form.patchValue(memberValue(item));
      this.form.controls.dni.disable();
      this.form.controls.credentials.disable();
    }
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty || this.image() !== null;
  }

  async save(): Promise<void> {
    const value = this.form.getRawValue();
    const body = toMemberWrite(value);
    if (!(await this.emailFree(body.email))) return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        const image = this.image();
        const id = this.item()?.id;
        if (id === undefined)
          await firstValueFrom(
            this.api.call(AdminMembersApi.endpoints.create, {
              body: { ...body, dni: value.dni, password: value.credentials.password },
              file: image,
            }),
          );
        else
          await firstValueFrom(this.api.call(AdminMembersApi.endpoints.update, { params: { id }, body, file: image }));
        this.settle();
      },
      success: this.item() ? "Miembro actualizado" : "Miembro registrado",
      failure: "No se pudo guardar el miembro",
      returnTo: memberListUrl(memberStatusOf(body.isActive)),
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (
      !(await this.flow.confirmDelete(
        "Eliminar miembro",
        "¿Estás seguro que deseas eliminar a este miembro del grupo?",
      ))
    )
      return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminMembersApi.endpoints.remove, { params: { id } }));
        this.settle();
      },
      success: "Miembro eliminado",
      failure: "No se pudo eliminar el miembro",
      returnTo: this.backTo(),
    });
  }

  /** The member's own email does not count as taken. */
  private async emailFree(email: string): Promise<boolean> {
    if (email === this.item()?.email) return true;
    let exists: boolean;
    try {
      ({ exists } = await firstValueFrom(this.api.call(AdminMembersApi.endpoints.emailExists, { query: { email } })));
    } catch {
      this.flow.notify("No se pudo verificar el correo");
      return false;
    }
    this.emailTaken.set(exists);
    if (exists) this.flow.notify("Este correo ya pertenece a otro miembro");
    return !exists;
  }

  private settle(): void {
    this.form.markAsPristine();
    this.image.set(null);
  }
}
