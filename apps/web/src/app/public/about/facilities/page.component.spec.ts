import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { FacilitiesData } from "@app/public/about/data";
import type { PublicEquipment, PublicSoftware } from "@gmcan/contracts/public";
import { beforeEach, describe, expect, it } from "vitest";

import FacilitiesPageComponent from "./page.component";

const MACHINE: PublicEquipment = {
  id: 1,
  groupId: 1,
  name: "ThinkStation P500",
  cpu: "Xeon E5-2698 · 18 / 36",
  ram: "256 GB ECC",
  gpu: "Quadro K6000 · 12 GB",
  storage: "512 GB SSD + 4 TB",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

const LAMMPS: PublicSoftware = {
  id: 3,
  groupId: 1,
  name: "LAMMPS",
  description: "Dinámica molecular a gran escala.",
  moreInfo: "https://lammps.sandia.gov/",
  methods: [{ id: 7, name: "Dinámica molecular clásica" }],
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

function render(data: Partial<FacilitiesData>) {
  const fixture = TestBed.createComponent(FacilitiesPageComponent);
  fixture.componentRef.setInput("facilities", {
    group: { facilities: "Trabajamos en el tercer piso." },
    equipment: [],
    software: [],
    ...data,
  } as FacilitiesData);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

function rows(page: HTMLElement) {
  return [...page.querySelectorAll("tbody tr")].map((row) => [...row.children].map((cell) => cell.textContent?.trim()));
}

describe("FacilitiesPageComponent", () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it("leads with the group's facilities text", () => {
    const page = render({});

    expect(page.querySelector("h1")?.textContent).toBe("Instalaciones y recursos");
    expect(page.querySelector("app-page-header p")?.textContent).toBe("Trabajamos en el tercer piso.");
  });

  it("counts the machines and lists one row each, with a dash for a missing gpu", () => {
    const page = render({ equipment: [MACHINE, { ...MACHINE, id: 2, name: "Dell Vostro 3710", gpu: null }] });

    expect(page.querySelector(".count")?.textContent).toBe("2 estaciones de trabajo y servidores.");
    expect(rows(page)).toEqual([
      ["ThinkStation P500", "Xeon E5-2698 · 18 / 36", "256 GB ECC", "Quadro K6000 · 12 GB", "512 GB SSD + 4 TB"],
      ["Dell Vostro 3710", "Xeon E5-2698 · 18 / 36", "256 GB ECC", "—", "512 GB SSD + 4 TB"],
    ]);
  });

  it("links each program to its site and to the methods that use it", () => {
    const program = render({ software: [LAMMPS] }).querySelector("#program-3")!;

    expect(program.querySelector("h3 a")?.getAttribute("href")).toBe("https://lammps.sandia.gov/");
    expect(program.querySelector(".methods a")?.getAttribute("href")).toBe("/about/methods#method-7");
  });

  it("names a program without a site as plain text", () => {
    const program = render({ software: [{ ...LAMMPS, moreInfo: null, methods: [] }] }).querySelector("#program-3")!;

    expect(program.querySelector("h3")?.textContent?.trim()).toBe("LAMMPS");
    expect(program.querySelector("a")).toBeNull();
  });

  it("shows no sections when the group lists nothing", () => {
    expect(render({}).querySelectorAll("h2")).toHaveLength(0);
  });
});
