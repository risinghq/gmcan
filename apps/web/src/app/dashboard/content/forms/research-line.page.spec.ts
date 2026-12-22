import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { ApiClient } from "@app/shared/services/api-client";
import type { AdminResearchLine } from "@gmcan/contracts/admin";
import { PublicLookupApi } from "@gmcan/contracts/routes";
import { of } from "rxjs";
import { beforeEach, describe, expect, it } from "vitest";

import ResearchLinePage from "./research-line.page";

@Component({ template: "" })
class ListStubComponent {}

const LINE: AdminResearchLine = {
  id: 7,
  groupId: 1,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  asset: null,
  glyph: "magnetism",
  methodIds: [1],
  inUse: false,
  translations: {
    es: { name: "Magnetismo", description: "<p>Espines.</p>", systems: "Imanes", thesisTopics: ["Skyrmiones"] },
    en: { name: "Magnetism", description: "<p>Spins.</p>", systems: "Magnets", thesisTopics: ["Skyrmions"] },
  },
};

interface SentRequest {
  body: unknown;
  params?: unknown;
}

function render(item: AdminResearchLine | null) {
  const sent: SentRequest[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "**", component: ListStubComponent }]),
      {
        provide: ApiClient,
        useValue: {
          call: (route: unknown, request: SentRequest) => {
            if (route !== PublicLookupApi.endpoints.get) sent.push(request);
            return of({});
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(ResearchLinePage);
  fixture.componentRef.setInput("item", item);
  fixture.componentRef.setInput("groupId", 1);
  fixture.componentRef.setInput("methods", [
    { id: 1, name: "DFT" },
    { id: 2, name: "Monte Carlo" },
  ]);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;

  const button = (name: string) =>
    [...page.querySelectorAll("button")].find((each) => each.textContent?.trim() === name)!;
  const act = async (event: () => void) => {
    event();
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const fill = (entries: Record<string, string>) =>
    act(() => {
      for (const [selector, value] of Object.entries(entries)) {
        const control = page.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(selector)!;
        control.value = value;
        control.dispatchEvent(new Event("input"));
        control.dispatchEvent(new Event("change"));
      }
    });
  const type = (selector: string, value: string) => fill({ [selector]: value });

  return { fixture, page, sent, button, act, fill, type };
}

describe("ResearchLinePage", () => {
  beforeEach(() => TestBed.resetTestingModule());

  it("sends the edited line with its new topic, methods and figure", async () => {
    const { page, sent, button, act, type } = render(LINE);

    await type("#es-name", "Magnetismo cuántico");
    await act(() => page.querySelectorAll<HTMLButtonElement>("button.list-add")[0]!.click());
    await type('[aria-label="Tema 2"]', "Vidrios de espín");
    await act(() =>
      [...page.querySelectorAll("label")].find((label) => label.textContent?.includes("Monte Carlo"))!.click(),
    );
    await type("#line-glyph", "");
    await act(() => button("Guardar cambios").click());

    expect(sent).toEqual([
      {
        params: { id: 7 },
        file: null,
        body: {
          translations: {
            es: {
              ...LINE.translations.es,
              name: "Magnetismo cuántico",
              thesisTopics: ["Skyrmiones", "Vidrios de espín"],
            },
            en: LINE.translations.en,
          },
          methodIds: [1, 2],
          glyph: null,
        },
      },
    ]);
  });

  it("holds the save while a topic is blank", async () => {
    const { page, button, act, type } = render(LINE);

    await act(() => page.querySelectorAll<HTMLButtonElement>("button.list-add")[0]!.click());
    expect(button("Guardar cambios").disabled).toBe(true);

    await type('[aria-label="Tema 2"]', "  ");
    expect(button("Guardar cambios").disabled).toBe(true);

    await type('[aria-label="Tema 2"]', "Vidrios de espín");
    expect(button("Guardar cambios").disabled).toBe(false);
  });

  it("creates a new line in the group with the chosen figure", async () => {
    const { sent, button, act, fill } = render(null);

    await fill({
      "#es-name": "Superficies",
      "#es-description": "Adsorción",
      "#es-systems": "Óxidos",
      "#en-name": "Surfaces",
      "#en-description": "Adsorption",
      "#en-systems": "Oxides",
      "#line-glyph": "hexagonal",
    });
    await act(() => button("Guardar línea").click());

    expect(sent).toMatchObject([{ body: { groupId: 1, glyph: "hexagonal", methodIds: [] } }]);
  });
});
