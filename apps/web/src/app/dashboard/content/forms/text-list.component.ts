import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { type FormArray, type FormControl, ReactiveFormsModule } from "@angular/forms";

import { requiredText } from "../../forms/text-fields";

@Component({
  selector: "app-text-list",
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  template: `
    <div class="mb-12">{{ label() }}</div>
    @for (control of list().controls; track control; let i = $index) {
      <div class="flex-news mb-12">
        <textarea
          class="input-category full-width"
          [formControl]="control"
          [attr.aria-label]="label() + ' ' + (i + 1)"
        ></textarea>
        <button
          type="button"
          class="text-link green-text ml-16"
          [attr.aria-label]="'Quitar ' + label().toLowerCase() + ' ' + (i + 1)"
          (click)="remove(i)"
        >
          Quitar
        </button>
      </div>
    }
    <button type="button" class="text-link green-text mb-12" (click)="add()">+ Agregar</button>
  `,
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
