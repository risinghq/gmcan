import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { FormArray, FormGroup, ReactiveFormsModule } from "@angular/forms";
import type { AboutService } from "@gmcan/contracts/public";

import { requiredText } from "../../forms/text-fields";

function serviceForm(service: AboutService = { title: "", description: "" }) {
  return new FormGroup({ title: requiredText(service.title), description: requiredText(service.description) });
}

export type ServiceForm = ReturnType<typeof serviceForm>;

export function serviceList(services: readonly AboutService[]): FormArray<ServiceForm> {
  return new FormArray(services.map(serviceForm));
}

@Component({
  selector: "app-service-fields",
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./service-fields.component.html",
})
export class ServiceFieldsComponent {
  readonly list = input.required<FormArray<ServiceForm>>();

  add(): void {
    this.list().push(serviceForm());
    this.list().markAsDirty();
  }

  remove(index: number): void {
    this.list().removeAt(index);
    this.list().markAsDirty();
  }
}
