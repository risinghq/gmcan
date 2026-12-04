import { ChangeDetectionStrategy, Component, input, linkedSignal, output } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { fieldProblem, filledEmail, focusFirstProblem } from "@app/shared/form-rules";

@Component({
  selector: "app-reset-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, FormRoot],
  templateUrl: "./reset-form.component.html",
  styleUrl: "./reset-form.component.scss",
})
export class ResetFormComponent {
  readonly address = input("");
  readonly pending = input(false);
  readonly failed = input(false);
  readonly requestLink = output<string>();
  readonly back = output<string>();

  protected readonly form = form(
    linkedSignal(() => ({ email: this.address() })),
    (path) => filledEmail(path.email),
    {
      submission: {
        action: async (reset) => {
          if (!this.pending()) this.requestLink.emit(reset.email().value());
        },
        onInvalid: focusFirstProblem,
      },
    },
  );
  protected readonly problem = fieldProblem;
}
