import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { type FieldTree, FormField } from "@angular/forms/signals";

@Component({
  selector: "app-text-list",
  imports: [FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./text-list.component.html",
})
export class TextListComponent {
  readonly label = input.required<string>();
  readonly list = input.required<FieldTree<string[]>>();

  add(): void {
    this.list()().value.update((entries) => [...entries, ""]);
    this.list()().markAsDirty();
  }

  remove(index: number): void {
    this.list()().value.update((entries) => entries.filter((_, at) => at !== index));
    this.list()().markAsDirty();
  }
}
