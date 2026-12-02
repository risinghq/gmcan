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
  template: `
    @for (service of list().controls; track service; let i = $index) {
      <fieldset class="flex-news mb-12" [formGroup]="service">
        <legend class="mb-12">Servicio {{ i + 1 }}</legend>
        <div class="full-width">
          <input class="input-category" formControlName="title" [attr.aria-label]="'Título del servicio ' + (i + 1)" />
          <textarea
            class="input-category"
            formControlName="description"
            [attr.aria-label]="'Descripción del servicio ' + (i + 1)"
          ></textarea>
        </div>
        <button
          type="button"
          class="text-link green-text ml-16"
          [attr.aria-label]="'Quitar servicio ' + (i + 1)"
          (click)="remove(i)"
        >
          Quitar
        </button>
      </fieldset>
    }
    <button type="button" class="text-link green-text mb-12" (click)="add()">+ Agregar servicio</button>
  `,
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
