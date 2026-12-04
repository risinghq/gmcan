import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { type FieldTree, FormField, type SchemaPathTree } from "@angular/forms/signals";
import { filled } from "@app/shared/form-rules";
import type { AboutService } from "@gmcan/contracts/public";

export function serviceRules(service: SchemaPathTree<AboutService>): void {
  filled(service.title);
  filled(service.description);
}

@Component({
  selector: "app-service-fields",
  imports: [FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./service-fields.component.html",
})
export class ServiceFieldsComponent {
  readonly list = input.required<FieldTree<AboutService[]>>();

  add(): void {
    this.list()().value.update((services) => [...services, { title: "", description: "" }]);
    this.list()().markAsDirty();
  }

  remove(index: number): void {
    this.list()().value.update((services) => services.filter((_, at) => at !== index));
    this.list()().markAsDirty();
  }
}
