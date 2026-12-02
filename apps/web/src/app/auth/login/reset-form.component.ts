import { ChangeDetectionStrategy, Component, ElementRef, inject, input, OnInit, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { SessionService } from "@app/shared/services/session.service";

import { fieldProblem } from "../field-problem";

@Component({
  selector: "app-reset-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    @let text = language().accessText;
    @let emailProblem = problem();
    <form [formGroup]="form" novalidate (ngSubmit)="submit()">
      <div class="field">
        <label class="field-label" for="reset-email">{{ text.email }}</label>
        <input
          class="field-control"
          id="reset-email"
          type="email"
          formControlName="email"
          autocomplete="username"
          [attr.aria-invalid]="emailProblem ? true : null"
          [attr.aria-describedby]="emailProblem ? 'reset-email-error' : null"
        />
        @if (emailProblem) {
          <p class="field-error" id="reset-email-error">{{ text[emailProblem] }}</p>
        }
      </div>

      @if (failed()) {
        <p class="field-error" role="alert">{{ text.sendFailed }}</p>
      }
      <button class="button button-primary" type="submit" [disabled]="pending()">{{ text.sendLink }}</button>
    </form>
    <button class="text-link action-link hit-area" type="button" (click)="back.emit(form.controls.email.value)">
      {{ text.backToSignIn }}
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
export class ResetFormComponent implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly address = input("");
  readonly pending = input(false);
  readonly failed = input(false);
  readonly requestLink = output<string>();
  readonly back = output<string>();

  protected readonly language = inject(SessionService).language;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ["", [Validators.required, Validators.email]],
  });
  private readonly attempted = signal(false);

  ngOnInit(): void {
    this.form.controls.email.setValue(this.address());
  }

  protected problem() {
    return this.attempted() ? fieldProblem(this.form.controls.email) : null;
  }

  protected submit(): void {
    if (this.pending()) return;

    if (this.form.invalid) {
      this.attempted.set(true);
      this.host.nativeElement.querySelector<HTMLElement>("#reset-email")?.focus();
      return;
    }

    this.requestLink.emit(this.form.controls.email.value);
  }
}
