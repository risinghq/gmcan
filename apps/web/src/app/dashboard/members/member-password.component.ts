import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { ApiClient } from "@app/shared/services/api-client";
import { PASSWORD_MIN_LENGTH } from "@gmcan/contracts/formats";
import { AdminMembersApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { passwordFields, passwordRules } from "./member-form";

/** Sets another member's password. The API closes that member's sessions when it does. */
@Component({
  selector: "app-member-password",
  imports: [FormRoot, FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../forms/content-form.scss",
  styles: `
    :host {
      display: block;
    }
  `,
  templateUrl: "./member-password.component.html",
})
export class MemberPasswordComponent {
  readonly memberId = input.required<number>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);

  readonly minPassword = PASSWORD_MIN_LENGTH;
  readonly form = form(signal(passwordFields()), passwordRules);
  readonly saving = signal(false);
  readonly canSave = computed(() => this.form().valid() && !this.saving());
  readonly mismatch = computed(() => {
    const confirm = this.form.confirmPassword();
    return confirm.dirty() && confirm.errors().some((error) => error.kind === "mismatch");
  });

  isDirty(): boolean {
    const { password, confirmPassword } = this.form().value();
    return password !== "" || confirmPassword !== "";
  }

  async save(): Promise<void> {
    if (!this.canSave()) return;
    this.saving.set(true);
    try {
      const { password } = this.form().value();
      await firstValueFrom(
        this.api.call(AdminMembersApi.endpoints.setPassword, { params: { id: this.memberId() }, body: { password } }),
      );
      this.form().reset(passwordFields());
      this.flow.notify("Contraseña actualizada");
    } catch {
      this.flow.notify("No se pudo actualizar la contraseña");
    } finally {
      this.saving.set(false);
    }
  }
}
