import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { applyEach, form } from "@angular/forms/signals";
import { describe, expect, it } from "vitest";

import { draft } from "../../forms/unsaved-changes";
import { ServiceFieldsComponent, serviceRules } from "./service-fields.component";

@Component({
  imports: [ServiceFieldsComponent],
  template: `<app-service-fields [list]="list" />`,
})
class ServiceFieldsHostComponent {
  readonly values = draft(() => [
    { title: "Simulación", description: "Dinámica molecular." },
    { title: "Asesoría", description: "Tesis." },
  ]);
  readonly list = form(this.values.value, (services) => applyEach(services, serviceRules));
}

function render() {
  const fixture = TestBed.createComponent(ServiceFieldsHostComponent);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const { list, values } = fixture.componentInstance;
  return { fixture, host, list, values };
}

describe("ServiceFieldsComponent", () => {
  it("removes the service whose button was pressed", () => {
    const { fixture, host, list, values } = render();

    host.querySelector<HTMLButtonElement>('[aria-label="Quitar servicio 1"]')?.click();
    fixture.detectChanges();

    expect(list().value()).toMatchObject([{ title: "Asesoría", description: "Tesis." }]);
    expect(host.querySelector<HTMLInputElement>('[aria-label="Título del servicio 1"]')?.value).toBe("Asesoría");
    expect(values.changed()).toBe(true);
  });

  it("adds a blank service that blocks saving until it is filled", () => {
    const { fixture, host, list } = render();

    [...host.querySelectorAll("button")].find((button) => button.textContent?.includes("Agregar"))?.click();
    fixture.detectChanges();

    expect(host.querySelector('[aria-label="Título del servicio 3"]')).not.toBeNull();
    expect(list().valid()).toBe(false);
  });
});
