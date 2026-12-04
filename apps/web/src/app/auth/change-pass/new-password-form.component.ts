import { ChangeDetectionStrategy, Component, input, output, signal } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { fieldProblem, focusFirstProblem, newPassword } from "@app/shared/form-rules";

import { PasswordRevealComponent } from "../password-reveal.component";

@Component({
  selector: "app-new-password-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, FormRoot, PasswordRevealComponent],
  templateUrl: "./new-password-form.component.html",
  styleUrl: "./new-password-form.component.scss",
})
export class NewPasswordFormComponent {
  readonly pending = input(false);
  readonly failed = input(false);
  readonly save = output<string>();

  protected readonly form = form(signal({ password: "" }), (path) => newPassword(path.password), {
    submission: {
      action: async (change) => {
        if (!this.pending()) this.save.emit(change.password().value());
      },
      onInvalid: focusFirstProblem,
    },
  });
  protected readonly problem = fieldProblem;
}
