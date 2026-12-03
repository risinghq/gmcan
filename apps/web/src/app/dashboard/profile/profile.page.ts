import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import {
  type AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators,
} from "@angular/forms";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { PublishabilityChipComponent } from "@app/dashboard/members/publishability/chip.component";
import { toNavigationAppError } from "@app/shared/errors/app-error";
import { ApiClient } from "@app/shared/services/api-client";
import { AuthService } from "@app/shared/services/auth.service";
import { LookupService } from "@app/shared/services/lookup.service";
import type { AdminMember } from "@gmcan/contracts/admin";
import { PASSWORD_MIN_LENGTH } from "@gmcan/contracts/formats";
import { AdminAccountApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { MemberFieldsComponent } from "../members/member-fields.component";
import { profileForm, profileValue, toProfileWrite } from "../members/member-form";

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const { password, confirmPassword } = group.value as { password?: string; confirmPassword?: string };
  return password === confirmPassword ? null : { passwordMismatch: true };
}

function passwordForm() {
  return new FormGroup(
    {
      password: new FormControl("", {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(PASSWORD_MIN_LENGTH)],
      }),
      confirmPassword: new FormControl("", { nonNullable: true }),
    },
    { validators: passwordsMatch },
  );
}

@Component({
  selector: "app-profile-page",
  imports: [ReactiveFormsModule, MemberFieldsComponent, PublishabilityChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../forms/content-form.scss",
  templateUrl: "./profile.page.html",
})
export default class ProfilePage implements OnInit, HasUnsavedChanges {
  readonly item = input.required<AdminMember>();

  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthService);
  private readonly flow = inject(ContentFormFlow);
  private readonly lookup = inject(LookupService);
  private readonly chip = viewChild.required(PublishabilityChipComponent);

  readonly minPassword = PASSWORD_MIN_LENGTH;
  readonly form = profileForm();
  readonly password = passwordForm();
  readonly image = signal<File | null>(null);
  readonly emailTaken = signal(false);
  readonly saving = signal(false);

  private readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  private readonly passwordValid = toSignal(this.password.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly canSave = computed(() => this.valid() && !this.saving());
  readonly canChangePassword = computed(() => this.passwordValid() && !this.saving());
  readonly memberType = computed(
    () => this.lookup.memberTypes().find((type) => type.code === this.item().memberTypeCode)?.nameSingular ?? "",
  );

  ngOnInit(): void {
    this.form.setValue(profileValue(this.item()));
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty || this.image() !== null || this.password.dirty;
  }

  async save(): Promise<void> {
    this.saving.set(true);
    try {
      await firstValueFrom(
        this.api.call(AdminAccountApi.endpoints.updateProfile, { body: toProfileWrite(this.form.getRawValue()) }),
      );
      const image = this.image();
      if (image) await firstValueFrom(this.api.call(AdminAccountApi.endpoints.uploadPhoto, { file: image }));
      this.form.markAsPristine();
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
      await firstValueFrom(this.auth.updateMyPassword({ newPassword: this.password.getRawValue().password }));
      this.password.reset();
      this.flow.notify("Contraseña actualizada");
    } catch {
      this.flow.notify("No se pudo actualizar la contraseña");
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
