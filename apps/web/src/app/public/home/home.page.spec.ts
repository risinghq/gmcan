import { TestBed } from "@angular/core/testing";
import { provideRouter, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { beforeEach, describe, expect, it } from "vitest";

import HomePage from "./home.page";
import type { HomeViewModel } from "./types";

const topic = (id: number, name: string) => ({
  id,
  name,
  description: `<p>${name} description</p>`,
  asset: null,
  glyph: null,
  groupId: 1,
  createdAt: "2024-01-01",
  updatedAt: "2024-01-01",
});

const home: HomeViewModel = {
  summary: "We simulate nanomaterials.",
  counters: [
    { kind: "members", value: 24, link: "/members" },
    { kind: "theses", value: 2, link: "/publications", queryParams: { type: "thesis" } },
    { kind: "talks", value: 1, link: "/publications", queryParams: { type: "conference_paper" } },
  ],
  researchLines: [topic(1, "Nanomagnetismo")],
  methods: [topic(2, "Monte Carlo")],
  recentWork: [
    {
      key: "project-1",
      kind: "Proyecto en curso",
      date: "desde junio 2020",
      title: "h-BNC project",
      source: "Financiado por VRIP",
      people: "J. Rojas Tapia",
      tag: "Nanosistemas hexagonales",
      reference: "B20130811",
      link: { kind: "route", path: "/projects" },
    },
    {
      key: "publication-2",
      kind: "Artículo",
      date: "marzo 2024",
      title: "Cu–Ag–Au nanoalloys",
      source: "Modelling and Simulation",
      people: "G. Cuba Supanta",
      tag: null,
      reference: "doi:10.1088/x",
      link: { kind: "external", url: "https://doi.org/10.1088/x" },
    },
  ],
  publicationTotal: 18,
  groupPhoto: "/assets/group.jpg",
  groupEmail: "gmcan@unmsm.edu.pe",
  news: [
    {
      slug: "dl-poly",
      title: "Introducción a DL_POLY",
      kind: "Charla",
      publishedAt: "2022-11-10",
      dateLabel: "10 nov 2022",
      author: "Justo Rojas Tapia",
    },
  ],
  newsTotal: 6,
};

function link(page: HTMLElement, text: string): HTMLAnchorElement | undefined {
  return [...page.querySelectorAll<HTMLAnchorElement>("a")].find((a) => a.textContent?.trim() === text);
}

async function open(view: HomeViewModel): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "", component: HomePage, resolve: { home: () => view } }], withComponentInputBinding()),
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl("/");
  return harness.routeNativeElement!;
}

describe("HomePage", () => {
  beforeEach(() => TestBed.resetTestingModule());

  it("orders the sections from the group's work to its news", async () => {
    const page = await open(home);
    const headings = [...page.querySelectorAll("h1, h2")].map((h) => h.textContent?.replace(/\s+/g, " ").trim());

    expect(headings).toEqual([
      "Métodos computacionales aplicados a nanomateriales",
      "Conoce nuestras líneas de investigación",
      "Conoce nuestros métodos de simulación",
      "Conoce nuestras publicaciones y proyectos recientes",
      "¿Estás interesado en hacer investigación con nosotros? Tesis, colaboraciones y servicios",
      "Conoce nuestras últimas noticias",
    ]);
  });

  it("links each counter to the list it counts", async () => {
    const page = await open(home);

    expect(link(page, "2 tesis sustentadas")?.getAttribute("href")).toBe("/publications?type=thesis");
    expect(link(page, "24 investigadores y estudiantes")?.getAttribute("href")).toBe("/members");
    expect(link(page, "1 ponencia en congreso")?.getAttribute("href")).toBe("/publications?type=conference_paper");
  });

  it("opens a publication at its DOI in a new tab and a project in the project list", async () => {
    const page = await open(home);
    const article = link(page, "Cu–Ag–Au nanoalloys");

    expect(article?.getAttribute("href")).toBe("https://doi.org/10.1088/x");
    expect(article?.target).toBe("_blank");
    expect(link(page, "h-BNC project")?.getAttribute("href")).toBe("/projects");
    expect(link(page, "Todas las publicaciones (18)")?.getAttribute("href")).toBe("/publications");
  });

  it("offers a way in for students, researchers and institutions", async () => {
    const page = await open(home);

    expect(link(page, "Ver temas de tesis abiertos")?.getAttribute("href")).toBe("/about/future-work");
    expect(link(page, "Escribir para proponer una colaboración")?.getAttribute("href")).toBe(
      "mailto:gmcan@unmsm.edu.pe",
    );
    expect(link(page, "Ver servicios")?.getAttribute("href")).toBe("/about#servicios");
  });

  it("leaves out the news section when there is no news", async () => {
    const page = await open({ ...home, news: [], newsTotal: 0 });

    expect(page.querySelector("app-home-news")).toBeNull();
    expect(link(page, "Introducción a DL_POLY")).toBeUndefined();
  });
});
