import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { SessionService } from "@app/shared/services/session.service";

import { fieldProblem } from "../field-problem";
import { PasswordRevealComponent } from "../password-reveal.component";

@Component({
  selector: "app-new-password-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PasswordRevealComponent, ReactiveFormsModule],
  template: `
    @let text = language().accessText;
    @let passwordProblem = problem();
    <form [formGroup]="form" novalidate (ngSubmit)="submit()">
      <div class="field">
        <label class="field-label" for="new-password">{{ text.newPassword }}</label>
        <app-password-reveal #reveal controls="new-password">
          <input
            class="field-control"
            id="new-password"
            [type]="reveal.type()"
            formControlName="password"
            autocomplete="new-password"
            [attr.aria-invalid]="passwordProblem ? true : null"
            aria-describedby="new-password-hint"
          />
        </app-password-reveal>
        @if (passwordProblem) {
          <p class="field-error" id="new-password-hint">{{ text[passwordProblem] }}</p>
        } @else {
          <p class="field-hint" id="new-password-hint">{{ text.short }}</p>
        }
      </div>

      @if (failed()) {
        <p class="field-error" role="alert">{{ text.saveFailed }}</p>
      }
      <button class="button button-primary" type="submit" [disabled]="pending()">{{ text.save }}</button>
    </form>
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
  `,
})
export class NewPasswordFormComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly pending = input(false);
  readonly failed = input(false);
  readonly save = output<string>();

  protected readonly language = inject(SessionService).language;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    password: ["", [Validators.required, Validators.minLength(8)]],
  });
  private readonly attempted = signal(false);

  protected problem() {
    return this.attempted() ? fieldProblem(this.form.controls.password) : null;
  }

  protected submit(): void {
    if (this.pending()) return;

    if (this.form.invalid) {
      this.attempted.set(true);
      this.host.nativeElement.querySelector<HTMLElement>("#new-password")?.focus();
      return;
    }

    this.save.emit(this.form.controls.password.value);
  }
}
