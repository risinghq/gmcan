import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { describe, expect, it } from "vitest";

import { CheckGroupComponent } from "./check-group.component";

@Component({
  imports: [CheckGroupComponent, ReactiveFormsModule],
  template: `<app-check-group label="Líneas" [options]="options" [formControl]="control" />`,
})
class HostComponent {
  readonly options = [
    { id: 1, name: "Nanosistemas" },
    { id: 2, name: "Magnetismo" },
    { id: 3, name: "Dinámica molecular" },
  ];
  readonly control = new FormControl<number[]>([2], { nonNullable: true });
}

async function render() {
  const fixture = TestBed.createComponent(HostComponent);
  await fixture.whenStable();
  const root: HTMLElement = fixture.nativeElement;
  const boxes = () => [...root.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
  return { fixture, root, boxes };
}

describe("CheckGroupComponent", () => {
  it("ticks the options the control holds, under its legend", async () => {
    const { root, boxes } = await render();

    expect(root.querySelector("legend")?.textContent?.trim()).toBe("Líneas");
    expect(boxes().map((box) => box.checked)).toEqual([false, true, false]);
  });

  it("writes each tick and untick back to the control", async () => {
    const { fixture, boxes } = await render();
    const control = fixture.componentInstance.control;

    boxes()[2]?.click();
    expect(control.value).toEqual([2, 3]);

    boxes()[1]?.click();
    expect(control.value).toEqual([3]);
    expect(control.dirty).toBe(true);
  });

  it("follows the control when it is reset or disabled", async () => {
    const { fixture, boxes } = await render();
    const control = fixture.componentInstance.control;

    control.setValue([1, 3]);
    control.disable();
    await fixture.whenStable();

    expect(boxes().map((box) => box.checked)).toEqual([true, false, true]);
    expect(boxes().every((box) => box.matches(":disabled"))).toBe(true);
  });
});
