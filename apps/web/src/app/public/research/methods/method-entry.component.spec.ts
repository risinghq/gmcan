import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { PublicMethod } from "@gmcan/contracts/public";
import { beforeEach, describe, expect, it } from "vitest";

import { MethodEntryComponent } from "./method-entry.component";

const DFT: PublicMethod = {
  id: 7,
  name: "DFT",
  summary: "Calcula la estructura electrónica.",
  description: "<p>Teoría del funcional de la densidad.</p>",
  asset: null,
  glyph: null,
  lines: [],
  software: [],
};

function render(method: Partial<PublicMethod>) {
  const fixture = TestBed.createComponent(MethodEntryComponent);
  fixture.componentRef.setInput("method", { ...DFT, ...method });
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return {
    host,
    facts: [...host.querySelectorAll("dt")].map(
      (term) => `${term.textContent?.trim()}: ${term.nextElementSibling?.textContent?.trim()}`,
    ),
    details: host.querySelector("details")!,
  };
}

describe("MethodEntryComponent", () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it("anchors the entry so a line can link to the method", () => {
    expect(render({}).host.id).toBe("method-7");
  });

  it("names the lines and programs that use the method", () => {
    const view = render({
      lines: [
        { id: 1, name: "Magnetismo" },
        { id: 2, name: "Superficies" },
      ],
      software: [
        { id: 3, name: "VASP" },
        { id: 4, name: "Quantum ESPRESSO" },
      ],
    });

    expect(view.facts).toEqual(["Lo usamos en: Magnetismo · Superficies", "Programas: VASP, Quantum ESPRESSO"]);
    expect([...view.host.querySelectorAll("dd a")].map((link) => link.getAttribute("href"))).toEqual([
      "/about/facilities#program-3",
      "/about/facilities#program-4",
    ]);
  });

  it("draws the method's figure in place of a photo", () => {
    const figure = render({ glyph: "monte-carlo", asset: "/assets/monte-carlo.webp" }).host.querySelector(".figure")!;

    expect(figure.querySelector("img")).toBeNull();
    expect(figure.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 96 56");
    expect(figure.querySelectorAll("circle.solid")).toHaveLength(13);
  });

  it("shows the photo when the method has no figure", () => {
    const figure = render({ asset: "/assets/monte-carlo.webp" }).host.querySelector(".figure")!;

    expect(figure.querySelector("svg")).toBeNull();
    expect(figure.querySelector("img")?.getAttribute("src")).toBe("/assets/monte-carlo.webp");
  });

  it("leaves out the facts list when nothing links to the method", () => {
    expect(render({}).host.querySelector("dl")).toBeNull();
  });

  it("keeps the method basis collapsed until the reader opens it", () => {
    const { details } = render({});

    expect(details.open).toBe(false);
    expect(details.querySelector(".basis")?.textContent).toBe("Teoría del funcional de la densidad.");
  });
});
