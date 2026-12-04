import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { disabled, form, FormField } from "@angular/forms/signals";
import { describe, expect, it } from "vitest";

import { filledList } from "../forms/rules";
import { CheckGroupComponent } from "./check-group.component";

@Component({
  imports: [CheckGroupComponent, FormField],
  template: `<app-check-group label="Líneas" [options]="options" [formField]="lines" />`,
})
class HostComponent {
  readonly options = [
    { id: 1, name: "Nanosistemas" },
    { id: 2, name: "Magnetismo" },
    { id: 3, name: "Dinámica molecular" },
  ];
  readonly locked = signal(false);
  readonly lines = form(signal([2]), (path) => {
    filledList(path);
    disabled(path, () => this.locked());
  });
}

async function render() {
  const fixture = TestBed.createComponent(HostComponent);
  await fixture.whenStable();
  const root: HTMLElement = fixture.nativeElement;
  const boxes = () => [...root.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
  return { fixture, host: fixture.componentInstance, root, boxes };
}

describe("CheckGroupComponent", () => {
  it("ticks the options the field holds, under a legend marked required", async () => {
    const { root, boxes } = await render();
    const legend = root.querySelector("legend");

    expect(legend?.textContent?.trim()).toBe("Líneas");
    expect(legend?.classList.contains("required")).toBe(true);
    expect(boxes().map((box) => box.checked)).toEqual([false, true, false]);
  });

  it("writes each tick and untick back to the field", async () => {
    const { host, boxes } = await render();

    boxes()[2]?.click();
    expect(host.lines().value()).toEqual([2, 3]);

    boxes()[1]?.click();
    boxes()[2]?.click();
    expect(host.lines().value()).toEqual([]);
    expect(host.lines().dirty()).toBe(true);
    expect(host.lines().valid()).toBe(false);
  });

  it("follows the field when it is set or disabled", async () => {
    const { fixture, host, boxes } = await render();

    host.lines().value.set([1, 3]);
    host.locked.set(true);
    await fixture.whenStable();

    expect(boxes().map((box) => box.checked)).toEqual([true, false, true]);
    expect(boxes().every((box) => box.matches(":disabled"))).toBe(true);
  });

  it("marks the field touched when focus leaves a box", async () => {
    const { host, boxes } = await render();

    boxes()[0]?.dispatchEvent(new FocusEvent("blur"));

    expect(host.lines().touched()).toBe(true);
  });
});
