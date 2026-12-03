import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastComponent } from "./toast.component";
import { ToastService } from "./toast.service";

describe("ToastComponent", () => {
  let region: HTMLElement;
  let toast: ToastService;
  let render: () => void;

  beforeEach(() => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ToastComponent);
    toast = TestBed.inject(ToastService);
    region = fixture.nativeElement.querySelector("[role=status]");
    render = () => fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  const shown = () => [...region.querySelectorAll(".toast span")].map((node) => node.textContent);

  it("announces a message and hides it after four seconds", () => {
    toast.show("Noticia publicada");
    render();
    expect(shown()).toEqual(["Noticia publicada"]);

    vi.advanceTimersByTime(4000);
    render();
    expect(shown()).toEqual([]);
  });

  it("replaces the current message and restarts its timer", () => {
    toast.show("Guardando");
    vi.advanceTimersByTime(3000);
    toast.show("Noticia guardada");
    vi.advanceTimersByTime(3000);
    render();

    expect(shown()).toEqual(["Noticia guardada"]);
  });

  it("closes from its dismiss button", () => {
    toast.show("Noticia eliminada");
    render();

    region.querySelector<HTMLButtonElement>("[aria-label='Cerrar aviso']")?.click();
    render();

    expect(shown()).toEqual([]);
  });
});
