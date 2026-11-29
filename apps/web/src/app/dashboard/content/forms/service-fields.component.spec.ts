import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";

import { ServiceFieldsComponent, serviceList } from "./service-fields.component";

@Component({
  imports: [ServiceFieldsComponent],
  template: `<app-service-fields [list]="list" />`,
})
class ServiceFieldsHostComponent {
  readonly list = serviceList([
    { title: "Simulación", description: "Dinámica molecular." },
    { title: "Asesoría", description: "Tesis." },
  ]);
}

function render() {
  const fixture = TestBed.createComponent(ServiceFieldsHostComponent);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host };
}

describe("ServiceFieldsComponent", () => {
  it("removes the service whose button was pressed", () => {
    const { fixture, host } = render();

    host.querySelector<HTMLButtonElement>('[aria-label="Quitar servicio 1"]')?.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.list.value).toEqual([{ title: "Asesoría", description: "Tesis." }]);
    expect(fixture.componentInstance.list.dirty).toBe(true);
  });

  it("adds a blank service that blocks saving until it is filled", () => {
    const { fixture, host } = render();

    [...host.querySelectorAll("button")].find((button) => button.textContent?.includes("Agregar"))?.click();
    fixture.detectChanges();

    expect(host.querySelector('[aria-label="Título del servicio 3"]')).not.toBeNull();
    expect(fixture.componentInstance.list.valid).toBe(false);
  });
});
