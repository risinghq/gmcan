import { ChangeDetectionStrategy, Component, ElementRef, inject, input, OnInit, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { SessionService } from "@app/shared/services/session.service";

import { fieldProblem } from "../field-problem";

@Component({
  selector: "app-reset-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: "./reset-form.component.html",
  styleUrl: "./reset-form.component.scss",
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
