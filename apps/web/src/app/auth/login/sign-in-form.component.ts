import { ChangeDetectionStrategy, Component, input, output, signal } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { fieldProblem, filledEmail, focusFirstProblem, password } from "@app/shared/form-rules";

import { PasswordRevealComponent } from "../password-reveal.component";

export interface Credentials {
  email: string;
  password: string;
}

@Component({
  selector: "app-sign-in-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, FormRoot, PasswordRevealComponent],
  templateUrl: "./sign-in-form.component.html",
  styleUrl: "./sign-in-form.component.scss",
})
export class SignInFormComponent {
  readonly pending = input(false);
  readonly rejection = input<string | null>(null);
  readonly offerPasskey = input(false);
  readonly signIn = output<Credentials>();
  readonly passkey = output();
  readonly forgot = output<string>();

  protected readonly form = form(
    signal<Credentials>({ email: "", password: "" }),
    (path) => {
      filledEmail(path.email);
      password(path.password);
    },
    {
      submission: {
        action: async (credentials) => {
          if (!this.pending()) this.signIn.emit(credentials().value());
        },
        onInvalid: focusFirstProblem,
      },
    },
  );
  protected readonly problem = fieldProblem;
}
