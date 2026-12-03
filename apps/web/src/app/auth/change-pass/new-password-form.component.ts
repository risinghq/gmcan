import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { fieldProblem } from "@app/shared/field-problem";

import { PasswordRevealComponent } from "../password-reveal.component";

@Component({
  selector: "app-new-password-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PasswordRevealComponent, ReactiveFormsModule],
  templateUrl: "./new-password-form.component.html",
  styleUrl: "./new-password-form.component.scss",
})
export class NewPasswordFormComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly pending = input(false);
  readonly failed = input(false);
  readonly save = output<string>();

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
