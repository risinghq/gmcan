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
  template: `
    @let text = language().accessText;
    @let emailProblem = problem("email");
    @let passwordProblem = problem("password");
    <form [formGroup]="form" novalidate (ngSubmit)="submit()">
      <div class="field">
        <label class="field-label" for="sign-in-email">{{ text.email }}</label>
        <input
          class="field-control"
          id="sign-in-email"
          type="email"
          formControlName="email"
          autocomplete="username"
          [attr.aria-invalid]="emailProblem ? true : null"
          [attr.aria-describedby]="emailProblem ? 'sign-in-email-error' : null"
        />
        @if (emailProblem) {
          <p class="field-error" id="sign-in-email-error">{{ text[emailProblem] }}</p>
        }
      </div>

      <div class="field">
        <label class="field-label" for="sign-in-password">{{ text.password }}</label>
        <app-password-reveal #reveal controls="sign-in-password">
          <input
            class="field-control"
            id="sign-in-password"
            [type]="reveal.type()"
            formControlName="password"
            autocomplete="current-password"
            [attr.aria-invalid]="passwordProblem ? true : null"
            [attr.aria-describedby]="passwordProblem ? 'sign-in-password-error' : null"
          />
        </app-password-reveal>
        @if (passwordProblem) {
          <p class="field-error" id="sign-in-password-error">{{ text[passwordProblem] }}</p>
        }
      </div>

      @if (rejected()) {
        <p class="field-error" role="alert">{{ text.rejected }}</p>
      }
      <button class="button button-primary" type="submit" [disabled]="pending()">{{ text.signIn }}</button>
    </form>
    <button class="text-link action-link hit-area" type="button" (click)="forgot.emit(form.controls.email.value)">
      {{ text.forgot }}
    </button>
  `,
  styles: `
    form {
      display: flex;
      flex-direction: column;
      gap: 18px;
      margin-top: 28px;
    }

    .button-primary {
      min-height: 48px;
      margin-top: 6px;
      font-size: 16px;
    }

    .action-link {
      margin-top: 24px;
      font-size: 15px;
      letter-spacing: normal;
      color: var(--green);
    }
  `,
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
