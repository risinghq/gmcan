import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { AboutView } from "@app/public/about/data";
import { beforeEach, describe, expect, it } from "vitest";

import AboutPageComponent from "./page.component";

const ABOUT: AboutView = {
  lead: "Estudiamos materiales desde la física computacional.",
  description: "<p>Somos un grupo de investigación.</p>",
  photoCaption: "El grupo en el laboratorio",
  objectives: ["Formar investigadores", "Publicar resultados"],
  servicesLead: "Ofrecemos cálculo y asesoría.",
  services: [
    { title: "Simulación", description: "Dinámica molecular a pedido." },
    { title: "Asesoría", description: "Acompañamiento en tesis." },
  ],
  photo: "/assets/group.webp",
  email: "grupo@uni.pe",
};

function render(about: Partial<AboutView> = {}) {
  const fixture = TestBed.createComponent(AboutPageComponent);
  fixture.componentRef.setInput("about", { ...ABOUT, ...about });
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe("AboutPageComponent", () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it("numbers the objectives in order", () => {
    const page = render();

    const objectives = [...page.querySelectorAll("app-objective-list li")].map((item) =>
      [...item.children].map((part) => part.textContent?.trim()),
    );

    expect(objectives).toEqual([
      ["1", "Formar investigadores"],
      ["2", "Publicar resultados"],
    ]);
  });

  it("shows each service as a titled card under the services anchor", () => {
    const page = render();

    const services = page.querySelector("#servicios");
    const cards = [...(services?.querySelectorAll("li") ?? [])].map((card) => [
      card.querySelector("h3")?.textContent?.trim(),
      card.querySelector("p")?.textContent?.trim(),
    ]);

    expect(cards).toEqual([
      ["Simulación", "Dinámica molecular a pedido."],
      ["Asesoría", "Acompañamiento en tesis."],
    ]);
  });

  it("asks about a service by mail to the group with an encoded subject", () => {
    const page = render();

    const ask = page.querySelector<HTMLAnchorElement>("#servicios a");

    expect(ask?.getAttribute("href")).toBe("mailto:grupo@uni.pe?subject=Consulta%20sobre%20servicios");
  });

  it("captions the group photo and drops the figure when there is none", () => {
    expect(render().querySelector("figcaption")?.textContent?.trim()).toBe("El grupo en el laboratorio");
    expect(render({ photo: null }).querySelector("figure")).toBeNull();
  });

  it("drops the objectives section when there are none", () => {
    expect(render({ objectives: [] }).querySelector("app-objective-list")).toBeNull();
  });
});
