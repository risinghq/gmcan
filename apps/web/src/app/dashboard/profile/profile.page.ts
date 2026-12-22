import { ChangeDetectionStrategy, Component, computed, inject, input, signal, viewChild } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { PublishabilityChipComponent } from "@app/dashboard/members/publishability/chip.component";
import { toNavigationAppError } from "@app/shared/errors/app-error";
import { ApiClient } from "@app/shared/services/api-client";
import { AuthService } from "@app/shared/services/auth.service";
import { LookupService } from "@app/shared/services/lookup.service";
import type { AdminMember } from "@gmcan/contracts/admin";
import { PASSWORD_MIN_LENGTH } from "@gmcan/contracts/formats";
import { AdminAccountApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { MemberFieldsComponent } from "../members/member-fields.component";
import {
  passwordChangeFields,
  passwordChangeRules,
  profileFields,
  profileRules,
  toProfileWrite,
} from "../members/member-form";
import { PasskeysComponent } from "./passkeys.component";

@Component({
  selector: "app-profile-page",
  imports: [FormRoot, FormField, MemberFieldsComponent, PasskeysComponent, PublishabilityChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../forms/content-form.scss",
  templateUrl: "./profile.page.html",
})
export default class ProfilePage implements HasUnsavedChanges {
  readonly item = input.required<AdminMember>();

  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthService);
  private readonly flow = inject(ContentFormFlow);
  private readonly lookup = inject(LookupService);
  private readonly chip = viewChild.required(PublishabilityChipComponent);

  readonly minPassword = PASSWORD_MIN_LENGTH;
  readonly edit = draft(() => profileFields(this.item()));
  readonly form = form(this.edit.value, profileRules);
  readonly password = form(signal(passwordChangeFields()), passwordChangeRules);
  /** The current password the API refused. The error clears once the member edits it. */
  private readonly refusedPassword = signal<string | null>(null);
  readonly image = signal<File | null>(null);
  readonly emailTaken = signal(false);
  readonly saving = signal(false);

  /** Changes that the save button sends. The password has its own button. */
  private readonly changed = computed(() => this.edit.changed() || this.image() !== null);
  readonly canSave = computed(() => this.form().valid() && this.changed() && !this.saving());
  readonly canChangePassword = computed(() => this.password().valid() && !this.saving());
  readonly mismatch = computed(() => {
    const confirm = this.password.confirmPassword();
    return confirm.dirty() && confirm.errors().some((error) => error.kind === "mismatch");
  });
  readonly wrongPassword = computed(() => this.refusedPassword() === this.password.currentPassword().value());
  readonly memberType = computed(
    () => this.lookup.memberTypes().find((type) => type.code === this.item().memberTypeCode)?.nameSingular ?? "",
  );

  isDirty(): boolean {
    return this.changed() || this.password().dirty();
  }

  async save(): Promise<void> {
    this.saving.set(true);
    try {
      await firstValueFrom(
        this.api.call(AdminAccountApi.endpoints.updateProfile, { body: toProfileWrite(this.form().value()) }),
      );
      const image = this.image();
      if (image) await firstValueFrom(this.api.call(AdminAccountApi.endpoints.uploadPhoto, { file: image }));
      this.edit.commit();
      this.form().reset();
      this.image.set(null);
      this.emailTaken.set(false);
      await firstValueFrom(this.auth.fetchCurrentUser());
      this.chip().refresh();
      this.flow.notify("Información actualizada");
    } catch (error) {
      this.saveFailed(error);
    } finally {
      this.saving.set(false);
    }
  }

  async changePassword(): Promise<void> {
    this.saving.set(true);
    try {
      const { currentPassword, password } = this.password().value();
      await firstValueFrom(this.auth.updateMyPassword({ currentPassword, newPassword: password }));
      this.password().reset(passwordChangeFields());
      this.refusedPassword.set(null);
      this.flow.notify("Contraseña actualizada");
    } catch (error) {
      if (refusesCurrentPassword(error)) this.refusedPassword.set(this.password().value().currentPassword);
      else this.flow.notify("No se pudo actualizar la contraseña");
    } finally {
      this.saving.set(false);
    }
  }

  /** The email is the only unique field a member edits, so a conflict means another member holds it. */
  private saveFailed(error: unknown): void {
    const taken = toNavigationAppError(error).code === "conflict";
    this.emailTaken.set(taken);
    this.flow.notify(taken ? "Este correo ya pertenece a otro miembro" : "No se pudo actualizar el perfil");
  }
}

/** The API names the current password in the error details when it does not match. */
function refusesCurrentPassword(error: unknown): boolean {
  const { code, details } = toNavigationAppError(error);
  if (code !== "invalid_request" || !Array.isArray(details)) return false;
  return details.some((issue: { path?: unknown[] }) => issue.path?.[0] === "currentPassword");
}
