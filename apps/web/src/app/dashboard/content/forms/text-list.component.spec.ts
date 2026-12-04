import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { form } from "@angular/forms/signals";
import { describe, expect, it } from "vitest";

import { filledEach } from "../../forms/rules";
import { TextListComponent } from "./text-list.component";

@Component({
  imports: [TextListComponent],
  template: `<app-text-list label="Objetivos" [list]="list" />`,
})
class TextListHostComponent {
  readonly list = form(signal(["Investigar", "Publicar"]), filledEach);
}

function render() {
  const fixture = TestBed.createComponent(TextListHostComponent);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, list: fixture.componentInstance.list };
}

describe("TextListComponent", () => {
  it("names every entry and its remove button by the list label and position", () => {
    const { host } = render();

    const entries = [...host.querySelectorAll("textarea")].map((entry) => entry.getAttribute("aria-label"));
    const removes = [...host.querySelectorAll("button")]
      .filter((button) => button.textContent?.trim() === "Quitar")
      .map((button) => button.getAttribute("aria-label"));

    expect(entries).toEqual(["Objetivos 1", "Objetivos 2"]);
    expect(removes).toEqual(["Quitar objetivos 1", "Quitar objetivos 2"]);
  });

  it("removes the entry whose button was pressed", () => {
    const { fixture, host, list } = render();

    host.querySelector<HTMLButtonElement>('[aria-label="Quitar objetivos 1"]')?.click();
    fixture.detectChanges();

    expect(list().value()).toEqual(["Publicar"]);
    expect([...host.querySelectorAll("textarea")].map((entry) => entry.value)).toEqual(["Publicar"]);
    expect(list().dirty()).toBe(true);
  });

  it("adds a blank entry that is invalid until it is filled", () => {
    const { fixture, host, list } = render();

    [...host.querySelectorAll("button")].find((button) => button.textContent?.includes("Agregar"))?.click();
    fixture.detectChanges();
    expect(list().valid()).toBe(false);

    const added = host.querySelector<HTMLTextAreaElement>('[aria-label="Objetivos 3"]')!;
    added.value = "Enseñar";
    added.dispatchEvent(new Event("input"));
    fixture.detectChanges();

    expect(list().value()).toEqual(["Investigar", "Publicar", "Enseñar"]);
    expect(list().valid()).toBe(true);
  });
});
