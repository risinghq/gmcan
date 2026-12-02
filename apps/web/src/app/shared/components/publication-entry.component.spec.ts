import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { describe, expect, it } from "vitest";

import { type ListedPublication, PublicationEntryComponent } from "./publication-entry.component";

const ASSET = { inline: "/files/paper.pdf", download: "/files/paper.pdf?download" };

function publication(overrides: Partial<ListedPublication> = {}): ListedPublication {
  return {
    id: 1,
    title: "Nanoaleaciones de oro",
    asset: ASSET,
    abstract: "Estudio de nanoaleaciones.",
    doi: "10.1000/xyz",
    url: null,
    publishedAt: "2024-03-01",
    kindCode: "journal_article",
    subtype: { kindCode: "journal_article", journalArticle: { journalId: 1, issue: 12 } },
    researchLineIds: [4],
    authors: [{ kind: "external", authorOrder: 1, name: "Ana Torres" }],
    date: "Marzo 2024",
    kindLabel: "Artículo",
    venue: "Nano Letters Vol. 12",
    place: null,
    lines: ["Nanomateriales"],
    ...overrides,
  };
}

async function render(pub: ListedPublication, inputs: Record<string, unknown> = {}): Promise<HTMLElement> {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(PublicationEntryComponent);
  fixture.componentRef.setInput("publication", pub);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const text = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();
const links = (element: HTMLElement) => [...element.querySelectorAll(".facts a")].map((link) => text(link));
const meta = (element: HTMLElement) => [...(element.querySelector(".meta")?.children ?? [])].map(text);

describe("PublicationEntryComponent", () => {
  it("shows date and venue, and the kind only when asked", async () => {
    expect(meta(await render(publication()))).toEqual(["Marzo 2024", "Nano Letters Vol. 12"]);

    TestBed.resetTestingModule();
    const withKind = await render(publication(), { withKind: true });
    expect(meta(withKind)).toEqual(["Marzo 2024", "Artículo", "Nano Letters Vol. 12"]);
  });

  it("links the title to the DOI, or to the file when there is none", async () => {
    const element = await render(publication(), { level: 3 });
    expect(element.querySelector("h3 a")?.getAttribute("href")).toBe("https://doi.org/10.1000/xyz");

    TestBed.resetTestingModule();
    const noDoi = await render(publication({ doi: null }));
    expect(noDoi.querySelector("h2 a")?.getAttribute("href")).toBe("/files/paper.pdf");
  });

  it("links a work without a DOI to its repository record", async () => {
    const record = "https://hdl.handle.net/20.500.12672/12312";
    const element = await render(publication({ doi: null, url: record }));

    expect(element.querySelector("h2 a")?.getAttribute("href")).toBe(record);
    expect(links(element)).toEqual(["Repositorio", "PDF"]);
    expect(element.querySelector(".facts a")?.getAttribute("href")).toBe(record);
  });

  it("offers the PDF for articles but not for conference papers", async () => {
    expect(links(await render(publication()))).toEqual(["doi:10.1000/xyz", "PDF"]);

    TestBed.resetTestingModule();
    const paper = publication({
      kindCode: "conference_paper",
      subtype: { kindCode: "conference_paper", conferencePaper: { eventId: null } },
    });
    expect(links(await render(paper))).toEqual(["doi:10.1000/xyz"]);
  });

  it("tags research lines and keeps the abstract behind a summary", async () => {
    const element = await render(publication());

    expect(text(element.querySelector(".tag"))).toBe("Nanomateriales");
    expect(text(element.querySelector("details summary"))).toBe("Resumen");
    expect(element.querySelector("details")?.open).toBe(false);
  });
});
