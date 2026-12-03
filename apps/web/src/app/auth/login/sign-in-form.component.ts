import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { SessionService } from "@app/shared/services/session.service";

import { fieldProblem } from "../field-problem";
import { PasswordRevealComponent } from "../password-reveal.component";

export interface Credentials {
  email: string;
  password: string;
}

@Component({
  selector: "app-sign-in-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PasswordRevealComponent, ReactiveFormsModule],
  templateUrl: "./sign-in-form.component.html",
  styleUrl: "./sign-in-form.component.scss",
})
export class SignInFormComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly pending = input(false);
  readonly rejected = input(false);
  readonly signIn = output<Credentials>();
  readonly forgot = output<string>();

  protected readonly language = inject(SessionService).language;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ["", [Validators.required, Validators.email]],
    password: ["", Validators.required],
  });
  private readonly attempted = signal(false);

  protected problem(field: keyof Credentials) {
    return this.attempted() ? fieldProblem(this.form.controls[field]) : null;
  }

  protected submit(): void {
    if (this.pending()) return;

    if (this.form.invalid) {
      this.attempted.set(true);
      const first = this.form.controls.email.invalid ? "email" : "password";
      this.host.nativeElement.querySelector<HTMLElement>(`#sign-in-${first}`)?.focus();
      return;
    }

    this.signIn.emit(this.form.getRawValue());
  }
}
