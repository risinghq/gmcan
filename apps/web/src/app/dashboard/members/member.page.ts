import { ChangeDetectionStrategy, Component, computed, inject, input, signal, viewChild } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { RouterLink } from "@angular/router";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { PublishabilityChipComponent } from "@app/dashboard/members/publishability/chip.component";
import { ApiClient } from "@app/shared/services/api-client";
import { AuthService } from "@app/shared/services/auth.service";
import { LookupService } from "@app/shared/services/lookup.service";
import type { AdminMember } from "@gmcan/contracts/admin";
import { PASSWORD_MIN_LENGTH } from "@gmcan/contracts/formats";
import { AdminMembersApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { MemberFieldsComponent } from "./member-fields.component";
import { memberFields, memberRules, toMemberCreate, toMemberWrite } from "./member-form";
import { MemberPasswordComponent } from "./member-password.component";
import { memberListUrl, memberStatusOf } from "./member-status";

@Component({
  selector: "app-member-edit-page",
  imports: [
    FormRoot,
    FormField,
    ContentFormComponent,
    MemberFieldsComponent,
    MemberPasswordComponent,
    PublishabilityChipComponent,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../forms/content-form.scss",
  templateUrl: "./member.page.html",
})
export default class MemberPage implements HasUnsavedChanges {
  readonly item = input<AdminMember | null>(null);

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  private readonly user = inject(AuthService).user;
  private readonly password = viewChild(MemberPasswordComponent);
  readonly lookup = inject(LookupService);

  readonly own = computed(() => this.item() !== null && this.item()?.id === this.user()?.id);
  readonly deleteBlocked = computed(() => {
    if (this.own()) return "No puedes eliminar tu propia cuenta.";
    if (this.item()?.inUse)
      return "Tiene noticias, publicaciones o proyectos a su nombre. Si ya no está en el grupo, márcalo como ex-miembro.";
    return null;
  });

  readonly minPassword = PASSWORD_MIN_LENGTH;
  readonly edit = draft(() => memberFields(this.item()));
  readonly form = form(
    this.edit.value,
    memberRules(() => this.item() !== null),
  );
  readonly mismatch = computed(() => {
    const confirm = this.form.credentials.confirmPassword();
    return confirm.dirty() && confirm.errors().some((error) => error.kind === "mismatch");
  });
  readonly backTo = computed(() => memberListUrl(memberStatusOf(this.item()?.isActive ?? 1)));
  readonly image = signal<File | null>(null);
  readonly emailTaken = signal(false);
  readonly saving = signal(false);

  /** Changes that the save button sends. The password has its own button. */
  readonly changed = computed(() => this.edit.changed() || this.image() !== null);

  isDirty(): boolean {
    return this.changed() || (this.password()?.isDirty() ?? false);
  }

  async save(): Promise<void> {
    const value = this.form().value();
    const body = toMemberWrite(value);
    if (!(await this.emailFree(body.email))) return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        const image = this.image();
        const id = this.item()?.id;
        if (id === undefined)
          await firstValueFrom(
            this.api.call(AdminMembersApi.endpoints.create, { body: toMemberCreate(value), file: image }),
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
    this.edit.commit();
    this.form().reset();
    this.image.set(null);
  }
}
