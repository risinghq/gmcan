import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { beforeEach, describe, expect, it } from "vitest";

import type { ResearchLineView } from "../types";
import ThesisTopicsPageComponent from "./page.component";

const LINE: ResearchLineView = {
  id: 2,
  name: "Nanomateriales",
  description: "<p>Grafeno y nanotubos.</p>",
  systems: "Grafeno",
  thesisTopics: ["Nanoporos en grafeno", "Transporte de agua en nanotubos"],
  asset: null,
  glyph: null,
  methods: [],
  publications: [],
  ongoingProjects: [],
};

function render(lines: ResearchLineView[]) {
  const fixture = TestBed.createComponent(ThesisTopicsPageComponent);
  fixture.componentRef.setInput("research", { lines, methods: [] });
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

function groups(page: HTMLElement) {
  return [...page.querySelectorAll("section")].map((section) => ({
    line: section.querySelector("h2")?.textContent?.trim(),
    count: section.querySelector(".count")?.textContent?.trim(),
    topics: [...section.querySelectorAll("li")].map((item) => item.textContent?.trim()),
  }));
}

describe("ThesisTopicsPageComponent", () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it("groups the open topics under their line, in order, and skips lines with none", () => {
    const page = render([
      { ...LINE, id: 1, name: "Magnetismo", thesisTopics: [] },
      LINE,
      { ...LINE, id: 3, name: "Superficies", thesisTopics: ["Adsorción de CO₂"] },
    ]);

    expect(groups(page)).toEqual([
      {
        line: "Nanomateriales",
        count: "2 temas",
        topics: ["Nanoporos en grafeno", "Transporte de agua en nanotubos"],
      },
      { line: "Superficies", count: "1 tema", topics: ["Adsorción de CO₂"] },
    ]);
  });

  it("names each group by its heading", () => {
    const section = render([LINE]).querySelector("section")!;

    expect(section.getAttribute("aria-labelledby")).toBe("topics-2");
    expect(section.querySelector("h2")?.id).toBe("topics-2");
  });

  it("sends the reader to the contact form", () => {
    expect(render([LINE]).querySelector("aside a")?.getAttribute("href")).toBe("/join-us");
  });
});
