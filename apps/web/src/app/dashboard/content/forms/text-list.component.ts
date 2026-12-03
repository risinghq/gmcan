import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { type FormArray, type FormControl, ReactiveFormsModule } from "@angular/forms";

import { requiredText } from "../../forms/text-fields";

@Component({
  selector: "app-text-list",
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./text-list.component.html",
})
export class TextListComponent {
  readonly label = input.required<string>();
  readonly list = input.required<FormArray<FormControl<string>>>();

  add(): void {
    this.list().push(requiredText());
    this.list().markAsDirty();
  }

  remove(index: number): void {
    this.list().removeAt(index);
    this.list().markAsDirty();
  }
}
