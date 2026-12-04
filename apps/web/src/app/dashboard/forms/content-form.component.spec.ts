import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { describe, expect, it } from "vitest";

import { ContentFormComponent } from "./content-form.component";

@Component({
  imports: [ContentFormComponent],
  template: `
    <app-content-form backTo="/dashboard/projects" saveLabel="Guardar" deleteLabel="Eliminar" [canSave]="true">
      <p>Campos</p>
      <button secondaryAction type="button">Concluir</button>
    </app-content-form>
  `,
})
class FormHost {}

describe("content form", () => {
  it("puts the page's secondary action in the footer between delete and save", async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(FormHost);
    await fixture.whenStable();

    const footer = (fixture.nativeElement as HTMLElement).querySelector(".form-actions")!;
    const labels = [...footer.querySelectorAll("button")].map((button) => button.textContent?.trim());

    expect(labels).toEqual(["Eliminar", "Concluir", "Guardar"]);
  });
});
